import { useCallback, useRef } from 'react';
import { View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

// Cloudflare Turnstile guards sign-up, sign-in, email codes and password resets against bots.
// Without a site key (local development) there is no check and no widget.
const siteKey = process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY;
// Turnstile only runs on hostnames listed for the widget, so the page claims the app's domain.
const baseUrl = new URL(
  process.env.EXPO_PUBLIC_SHARE_URL ?? 'https://thepulsedrop.nirjalbhurtel.com.np',
).origin;

const page = (key: string) => `<!doctype html>
<html><head>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>html,body{margin:0;background:transparent;display:flex;justify-content:center}</style>
<script>
function send(m){window.ReactNativeWebView.postMessage(JSON.stringify(m))}
function init(){
  window.wid=turnstile.render('#w',{
    sitekey:${JSON.stringify(key)},
    size:'flexible',
    theme:'light',
    'refresh-expired':'auto',
    callback:function(t){send({token:t})},
    'expired-callback':function(){send({token:null})},
    'error-callback':function(){send({token:null})}
  });
}
</script>
<script src="https://challenges.cloudflare.com/turnstile/v0/api.js?onload=init&render=explicit" async defer></script>
</head><body><div id="w"></div></body></html>`;

// Waiting longer than this means the check is stuck; the request then goes without a token
// and Supabase answers captcha_failed, which the form shows.
const TOKEN_WAIT_MS = 15_000;

// Each token works once. take() hands out the current one (or waits for the next), then
// starts a fresh check so the following request has its own.
export function useCaptcha() {
  const webView = useRef<WebView>(null);
  const token = useRef<string | undefined>(undefined);
  const waiting = useRef<((token: string) => void)[]>([]);

  const onMessage = useCallback((event: WebViewMessageEvent) => {
    const next = (JSON.parse(event.nativeEvent.data) as { token: string | null }).token;
    token.current = next ?? undefined;
    if (next) waiting.current.splice(0).forEach((resolve) => resolve(next));
  }, []);

  const take = useCallback(async () => {
    if (!siteKey) return undefined;
    const current =
      token.current ??
      (await new Promise<string | undefined>((resolve) => {
        waiting.current.push(resolve);
        setTimeout(() => resolve(undefined), TOKEN_WAIT_MS);
      }));
    token.current = undefined;
    webView.current?.injectJavaScript(
      'window.wid!==undefined&&turnstile.reset(window.wid);true;',
    );
    return current;
  }, []);

  const captcha = siteKey ? (
    <View className="h-[70px] overflow-hidden">
      <WebView
        ref={webView}
        source={{ html: page(siteKey), baseUrl }}
        onMessage={onMessage}
        originWhitelist={['*']}
        scrollEnabled={false}
        style={{ backgroundColor: 'transparent' }}
      />
    </View>
  ) : null;

  return { captcha, take };
}
