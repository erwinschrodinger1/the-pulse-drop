import { SHARE_URL } from '@/lib/share';

// In-app legal documents. Kept out of locales/ because they are long-form text: each language
// has its own copy, and languages without one fall back to English.
// shortcut: drafted to match how the app works; have a lawyer in Nepal review before launch.

export type LegalDoc = 'terms' | 'privacy' | 'credits';

type Section = { heading: string; paragraphs?: string[]; bullets?: string[] };
type Document = { title: string; updated: string; intro: string; sections: Section[] };

// Follows the share domain (.env EXPO_PUBLIC_SHARE_URL) so it moves with the real domain.
export const CONTACT_EMAIL = `contact@${new URL(SHARE_URL).host}`;

const UPDATED = '11 December 2026';
const UPDATED_NE = '११ डिसेम्बर २०२६';

const en: Record<LegalDoc, Document> = {
  terms: {
    title: 'Terms of Use',
    updated: UPDATED,
    intro:
      'the pulse drop is a free, non-profit community app that connects people who need blood with people who can give it. By using the app you agree to these terms.',
    sections: [
      {
        heading: 'Free and non-profit',
        paragraphs: [
          'The app is free to use. We do not charge donors, families, hospitals or organisers, and we do not sell anything through the app.',
          'Blood donation here is always voluntary and unpaid. Nobody may ask for, offer or accept money, gifts or favours in exchange for blood. If anyone does, report the request or drive and contact us.',
        ],
      },
      {
        heading: 'Not a medical service',
        paragraphs: [
          'We are not a hospital, blood bank or medical provider. The eligibility guidance in the app (age, weight, time since your last donation) is general information; the hospital or blood bank always screens donors and makes the final decision.',
          'We cannot guarantee that a request will find donors or that a donor will arrive. In an emergency, contact the hospital and its blood bank directly as well.',
        ],
      },
      {
        heading: 'Your account',
        bullets: [
          'You must be at least 18 to use the app.',
          'Give accurate information about yourself, and keep your phone number current: donors and families use it to reach each other.',
          'Identity verification is needed to post requests or host drives. Only upload your own documents.',
          'You are responsible for what happens under your account.',
        ],
      },
      {
        heading: 'Requests and blood drives',
        bullets: [
          "Post requests only for real patients, with a genuine doctor's requisition.",
          'Host drives only for real events you are organising, with accurate dates, times and venues.',
          "Accept a request only if you intend to go. If you can't make it, release your spot so someone else can take it.",
          'Treat everyone you meet through the app with respect. Use contact details only to arrange the donation.',
        ],
      },
      {
        heading: 'What is not allowed',
        bullets: [
          'Buying or selling blood, or asking for payment of any kind.',
          'Fake, misleading or duplicate requests and drives.',
          'Spam, advertising, harassment or offensive content.',
          "Collecting other users' details for any purpose other than the donation.",
          'Trying to earn credits by faking donations, accounts or sign-ups.',
        ],
      },
      {
        heading: 'Reports and removal',
        paragraphs: [
          'Anyone can report a request or drive. Our team reviews reports and may take content down, remove credits that were earned through it, or suspend accounts that break these terms.',
        ],
      },
      {
        heading: 'Credits and rewards',
        paragraphs: [
          'Credits recognise your contribution and can be exchanged for offers from our partners. They have no cash value. See "How credits work" for the details.',
        ],
      },
      {
        heading: 'Changes and contact',
        paragraphs: [
          'We may update these terms as the app grows; we will tell you in the app when we make important changes.',
          `Questions? Write to ${CONTACT_EMAIL}.`,
        ],
      },
    ],
  },

  privacy: {
    title: 'Privacy Policy',
    updated: UPDATED,
    intro:
      'We collect only what the app needs to connect donors with people who need blood, and we never sell your data or use it for advertising.',
    sections: [
      {
        heading: 'What we collect',
        bullets: [
          'Account: your email address and name.',
          'Donor profile: phone number, blood group, date of birth, weight, availability and your home location.',
          'Identity verification: photos of your ID document and a selfie.',
          "Activity: requests you post (including the doctor's requisition photo), requests you accept, drives you host or join, donations you log, reports you send, and your credits and rewards.",
          'Your current location, only when you use features that need it (setting a pin, or "All" nearest to you). We use it on your phone to sort results and do not store it.',
          'Optional: a profile photo and drive banners.',
        ],
      },
      {
        heading: 'Who sees what',
        bullets: [
          'Your phone number is shared only between a family and the donors who accepted their request, and only after accepting. No one else sees it.',
          'Your home location is never shown to anyone. Others see only an approximate distance in kilometres.',
          'Your blood group, date of birth and weight are used for matching and eligibility; they are not shown to other users.',
          'Requests you post (patient name, blood group, hospital and the requisition photo) are visible to signed-in users while the request is live.',
          'Drives you host are visible to signed-in users. Who joins a drive is not shown to anyone.',
          'Reports are anonymous: the person reported never learns who reported them.',
          'Your ID documents are private: only you and our review team can see them.',
          "Profile photos and drive banners are stored so that anyone with the image link can open them. Don't use a photo you want kept private.",
        ],
      },
      {
        heading: 'Services we use',
        bullets: [
          'Supabase hosts our database, sign-in and file storage.',
          'Maps are drawn with OpenFreeMap; to show a map, your phone loads map images for the area you are viewing.',
          "Addresses for map pins come from your phone's own location service.",
          "When you share something, your phone's share sheet passes it to the app you choose.",
        ],
      },
      {
        heading: 'How long we keep it',
        paragraphs: [
          'We keep your data while your account is active. When you delete your account, your profile, documents, photos, activity and credits are deleted, and requests and drives you posted are removed with it.',
        ],
      },
      {
        heading: 'Your choices',
        bullets: [
          'Edit your profile at any time, and turn off availability to stop appearing to requests.',
          "Turn location permission off in your phone's settings; you can still place pins by hand.",
          'Delete your account at any time from Edit profile. This removes your profile, documents, photos and activity.',
          `To get a copy of your data, write to ${CONTACT_EMAIL}.`,
        ],
      },
      {
        heading: 'Security',
        paragraphs: [
          'Access to every record is checked by the database itself, so users can only reach what they are meant to. No system is perfect; if you notice a problem, tell us right away.',
        ],
      },
      {
        heading: 'Children',
        paragraphs: ['The app is for people aged 18 and over.'],
      },
      {
        heading: 'Contact',
        paragraphs: [`Questions or requests about your data: ${CONTACT_EMAIL}.`],
      },
    ],
  },

  credits: {
    title: 'How credits work',
    updated: UPDATED,
    intro:
      'Credits are a thank-you for giving blood and helping others give. They are not money, and the pulse drop never handles money.',
    sections: [
      {
        heading: 'Non-profit, no money involved',
        bullets: [
          'Credits have no cash value. They cannot be bought, sold, transferred to another person or exchanged for money.',
          'We never charge for anything, and we never pay or reward anyone with money for blood.',
          'Offers you can exchange credits for are provided by partner organisations as part of their corporate social responsibility (CSR). The partners fund them; we only connect donors to them.',
        ],
      },
      {
        heading: 'How you earn them',
        bullets: [
          'Log a donation: 30 credits, at most once every 3 months (the safe gap between donations).',
          'Verify your identity: 50, once.',
          'The family confirms you donated for their request: 50 more.',
          'Someone accepts a request through your shared link: 20.',
          'Someone joins a drive you organise: 10 per person, up to 100 people per drive.',
          'Join a blood drive: 5.',
          'Someone joins a drive through your shared link: 5.',
        ],
      },
      {
        heading: 'When credits are taken back',
        paragraphs: [
          'Credits follow what earned them. Deleting a logged donation, releasing a request, leaving a drive, or a drive being cancelled or taken down removes the related credits. Credits earned through fake activity may be removed and the account suspended.',
        ],
      },
      {
        heading: 'Levels',
        paragraphs: [
          'Your donor level (Bronze, Silver, Gold, Platinum) follows the credits you have earned in total. Exchanging credits never lowers your level.',
        ],
      },
      {
        heading: 'Exchanging credits',
        bullets: [
          'Each offer shows its cost, terms and any limits. Offers depend on partners and may change, run out or end.',
          'When you redeem, the credits are spent and you get a code to show the partner. Codes cannot be swapped for cash.',
          'The partner provides the discount or service and its own terms apply. Contact us if a partner does not honour a code.',
        ],
      },
      {
        heading: 'Changes',
        paragraphs: [
          `We may adjust how credits are earned and what offers are available. Questions: ${CONTACT_EMAIL}.`,
        ],
      },
    ],
  },
};

const ne: Record<LegalDoc, Document> = {
  terms: {
    title: 'प्रयोगका सर्तहरू',
    updated: UPDATED_NE,
    intro:
      'the pulse drop रगत चाहिने व्यक्ति र रगत दिन सक्ने व्यक्तिलाई जोड्ने निःशुल्क, गैरनाफामूलक सामुदायिक एप हो। एप प्रयोग गरेर तपाईं यी सर्तहरूमा सहमत हुनुहुन्छ।',
    sections: [
      {
        heading: 'निःशुल्क र गैरनाफामूलक',
        paragraphs: [
          'एप प्रयोग निःशुल्क छ। हामी दाता, परिवार, अस्पताल वा आयोजकसँग कुनै शुल्क लिँदैनौं, र एपमार्फत केही बेच्दैनौं।',
          'यहाँ रक्तदान सधैं स्वैच्छिक र निःशुल्क हुन्छ। रगतको बदलामा कसैले पैसा, उपहार वा अन्य फाइदा माग्न, दिन वा लिन पाउँदैन। कसैले त्यसो गरेमा अनुरोध वा कार्यक्रम रिपोर्ट गर्नुहोस् र हामीलाई सम्पर्क गर्नुहोस्।',
        ],
      },
      {
        heading: 'चिकित्सा सेवा होइन',
        paragraphs: [
          'हामी अस्पताल, ब्लड बैंक वा चिकित्सा सेवा प्रदायक होइनौं। एपमा भएको योग्यता सम्बन्धी जानकारी (उमेर, तौल, पछिल्लो रक्तदानपछिको समय) सामान्य मार्गदर्शन मात्र हो; अन्तिम निर्णय अस्पताल वा ब्लड बैंकको जाँचले गर्छ।',
          'अनुरोधमा दाता भेटिन्छन् वा दाता आइपुग्छन् भन्ने ग्यारेन्टी हामी दिन सक्दैनौं। आपत्कालमा अस्पताल र त्यसको ब्लड बैंकमा पनि सिधै सम्पर्क गर्नुहोस्।',
        ],
      },
      {
        heading: 'तपाईंको खाता',
        bullets: [
          'एप प्रयोग गर्न तपाईं कम्तीमा १८ वर्षको हुनुपर्छ।',
          'आफ्नोबारे सही जानकारी दिनुहोस् र फोन नम्बर अद्यावधिक राख्नुहोस्; दाता र परिवारले एकअर्कालाई यसैमा सम्पर्क गर्छन्।',
          'अनुरोध गर्न वा कार्यक्रम आयोजना गर्न पहिचान प्रमाणीकरण चाहिन्छ। आफ्नै कागजात मात्र अपलोड गर्नुहोस्।',
          'तपाईंको खाताबाट हुने काम तपाईंको जिम्मेवारी हो।',
        ],
      },
      {
        heading: 'अनुरोध र रक्तदान कार्यक्रम',
        bullets: [
          'वास्तविक बिरामीका लागि, साँचो डाक्टरको माग-पत्रसहित मात्र अनुरोध गर्नुहोस्।',
          'आफूले आयोजना गरिरहेको वास्तविक कार्यक्रम, सही मिति, समय र स्थानसहित मात्र राख्नुहोस्।',
          'जाने इरादा भए मात्र अनुरोध स्वीकार गर्नुहोस्। जान नसक्ने भएमा अरूले लिन सकून् भनेर ठाउँ छोड्नुहोस्।',
          'एपमार्फत भेटिने सबैलाई सम्मान गर्नुहोस्। सम्पर्क विवरण रक्तदान मिलाउन मात्र प्रयोग गर्नुहोस्।',
        ],
      },
      {
        heading: 'अनुमति नभएका कुरा',
        bullets: [
          'रगत किनबेच गर्ने वा कुनै पनि किसिमको भुक्तानी माग्ने।',
          'नक्कली, भ्रामक वा दोहोरो अनुरोध र कार्यक्रम।',
          'स्प्याम, विज्ञापन, दुर्व्यवहार वा आपत्तिजनक सामग्री।',
          'रक्तदानबाहेक अन्य उद्देश्यका लागि अरू प्रयोगकर्ताको विवरण सङ्कलन।',
          'नक्कली रक्तदान, खाता वा सहभागिताबाट क्रेडिट कमाउन खोज्ने।',
        ],
      },
      {
        heading: 'रिपोर्ट र हटाउने',
        paragraphs: [
          'जोकोहीले अनुरोध वा कार्यक्रम रिपोर्ट गर्न सक्छन्। हाम्रो टोलीले रिपोर्ट जाँचेर सामग्री हटाउन, त्यसबाट कमाएका क्रेडिट हटाउन वा यी सर्त तोड्ने खाता निलम्बन गर्न सक्छ।',
        ],
      },
      {
        heading: 'क्रेडिट र पुरस्कार',
        paragraphs: [
          'क्रेडिटले तपाईंको योगदानको कदर गर्छ र साझेदारहरूका अफरसँग साट्न सकिन्छ। यसको कुनै नगद मूल्य छैन। विस्तृत जानकारी "क्रेडिट कसरी काम गर्छ" मा हेर्नुहोस्।',
        ],
      },
      {
        heading: 'परिवर्तन र सम्पर्क',
        paragraphs: [
          'एप बढ्दै जाँदा हामी यी सर्त अद्यावधिक गर्न सक्छौं; महत्त्वपूर्ण परिवर्तन भए एपमै जानकारी दिनेछौं।',
          `प्रश्न भए ${CONTACT_EMAIL} मा लेख्नुहोस्।`,
        ],
      },
    ],
  },

  privacy: {
    title: 'गोपनीयता नीति',
    updated: UPDATED_NE,
    intro:
      'दाता र रगत चाहिने व्यक्तिलाई जोड्न एपलाई चाहिने कुरा मात्र हामी सङ्कलन गर्छौं। हामी तपाईंको डाटा कहिल्यै बेच्दैनौं वा विज्ञापनमा प्रयोग गर्दैनौं।',
    sections: [
      {
        heading: 'हामी के सङ्कलन गर्छौं',
        bullets: [
          'खाता: इमेल ठेगाना र नाम।',
          'दाता प्रोफाइल: फोन नम्बर, रक्त समूह, जन्म मिति, तौल, उपलब्धता र घरको स्थान।',
          'पहिचान प्रमाणीकरण: परिचयपत्रका फोटो र सेल्फी।',
          'गतिविधि: तपाईंले गरेका अनुरोध (डाक्टरको माग-पत्रको फोटोसहित), स्वीकार गरेका अनुरोध, आयोजना वा सहभागी भएका कार्यक्रम, थपेका रक्तदान, पठाएका रिपोर्ट, र क्रेडिट तथा पुरस्कार।',
          'तपाईंको हालको स्थान, यसको आवश्यकता पर्ने सुविधा प्रयोग गर्दा मात्र (पिन राख्दा वा "सबै" नजिकको क्रममा हेर्दा)। यो तपाईंको फोनमै नतिजा मिलाउन प्रयोग हुन्छ र हामी यसलाई सुरक्षित राख्दैनौं।',
          'ऐच्छिक: प्रोफाइल फोटो र कार्यक्रमका ब्यानर।',
        ],
      },
      {
        heading: 'कसले के देख्छ',
        bullets: [
          'तपाईंको फोन नम्बर परिवार र उनीहरूको अनुरोध स्वीकार गर्ने दाताबीच मात्र, स्वीकार गरेपछि मात्र साझा हुन्छ। अरू कसैले देख्दैन।',
          'तपाईंको घरको स्थान कसैलाई देखाइँदैन। अरूले अनुमानित दूरी (कि.मी.) मात्र देख्छन्।',
          'रक्त समूह, जन्म मिति र तौल मिलान र योग्यताका लागि प्रयोग हुन्छन्; अरू प्रयोगकर्तालाई देखाइँदैनन्।',
          'तपाईंले गरेका अनुरोध (बिरामीको नाम, रक्त समूह, अस्पताल र माग-पत्रको फोटो) सक्रिय रहुन्जेल साइन इन भएका प्रयोगकर्ताले देख्छन्।',
          'तपाईंले आयोजना गरेका कार्यक्रम साइन इन भएका प्रयोगकर्ताले देख्छन्। कार्यक्रममा को सामेल भयो भन्ने कसैलाई देखाइँदैन।',
          'रिपोर्ट गोप्य हुन्छन्: रिपोर्ट गरिएको व्यक्तिले कसले रिपोर्ट गर्‍यो थाहा पाउँदैन।',
          'तपाईंका परिचयपत्र गोप्य हुन्छन्: तपाईं र हाम्रो जाँच टोलीले मात्र देख्छ।',
          'प्रोफाइल फोटो र कार्यक्रमका ब्यानर यसरी राखिन्छन् कि फोटोको लिङ्क भएको जोकोहीले खोल्न सक्छ। गोप्य राख्न चाहेको फोटो प्रयोग नगर्नुहोस्।',
        ],
      },
      {
        heading: 'हामीले प्रयोग गर्ने सेवा',
        bullets: [
          'Supabase ले हाम्रो डाटाबेस, साइन इन र फाइल भण्डारण होस्ट गर्छ।',
          'नक्सा OpenFreeMap बाट बन्छ; नक्सा देखाउन तपाईंको फोनले हेरिरहेको क्षेत्रका नक्सा-चित्र लोड गर्छ।',
          'नक्साको पिनको ठेगाना तपाईंको फोनकै स्थान सेवाबाट आउँछ।',
          'केही सेयर गर्दा तपाईंको फोनको सेयर विकल्पले तपाईंले छानेको एपलाई पठाउँछ।',
        ],
      },
      {
        heading: 'हामी कति समय राख्छौं',
        paragraphs: [
          'खाता सक्रिय रहुन्जेल हामी तपाईंको डाटा राख्छौं। खाता मेटाउँदा प्रोफाइल, कागजात, गतिविधि र क्रेडिट मेटिन्छन्। तपाईंले राखेका अनुरोध र कार्यक्रम पनि हट्छन्।',
        ],
      },
      {
        heading: 'तपाईंका विकल्प',
        bullets: [
          'प्रोफाइल जुनसुकै बेला सम्पादन गर्नुहोस्, र अनुरोधमा नदेखिन उपलब्धता बन्द गर्नुहोस्।',
          'फोनको सेटिङमा स्थान अनुमति बन्द गर्न सक्नुहुन्छ; पिन हातैले राख्न सकिन्छ।',
          'प्रोफाइल सम्पादनबाट जुनसुकै बेला खाता मेटाउन सक्नुहुन्छ। यसले प्रोफाइल, कागजात, फोटो र गतिविधि हटाउँछ।',
          `आफ्नो डाटाको प्रति लिन ${CONTACT_EMAIL} मा लेख्नुहोस्।`,
        ],
      },
      {
        heading: 'सुरक्षा',
        paragraphs: [
          'हरेक रेकर्डमा पहुँच डाटाबेस आफैंले जाँच्छ, त्यसैले प्रयोगकर्ताले आफूले पाउनुपर्ने मात्र पाउँछन्। कुनै प्रणाली पूर्ण हुँदैन; समस्या देख्नुभयो भने तुरुन्तै भन्नुहोस्।',
        ],
      },
      {
        heading: 'बालबालिका',
        paragraphs: ['यो एप १८ वर्ष वा माथिका व्यक्तिका लागि हो।'],
      },
      {
        heading: 'सम्पर्क',
        paragraphs: [`तपाईंको डाटा सम्बन्धी प्रश्न वा अनुरोध: ${CONTACT_EMAIL}।`],
      },
    ],
  },

  credits: {
    title: 'क्रेडिट कसरी काम गर्छ',
    updated: UPDATED_NE,
    intro:
      'क्रेडिट रगत दिएकोमा र अरूलाई रगत दिन मद्दत गरेकोमा धन्यवाद हो। यो पैसा होइन, र the pulse drop ले कहिल्यै पैसाको कारोबार गर्दैन।',
    sections: [
      {
        heading: 'गैरनाफामूलक, पैसाको कारोबार छैन',
        bullets: [
          'क्रेडिटको कुनै नगद मूल्य छैन। यसलाई किन्न, बेच्न, अरूलाई सार्न वा पैसासँग साट्न मिल्दैन।',
          'हामी कुनै शुल्क लिँदैनौं, र रगतका लागि कसैलाई पैसा वा पुरस्कार दिँदैनौं।',
          'क्रेडिटसँग साट्न मिल्ने अफर साझेदार संस्थाहरूले आफ्नो संस्थागत सामाजिक उत्तरदायित्व (CSR) अन्तर्गत उपलब्ध गराउँछन्। खर्च साझेदारले बेहोर्छन्; हामी दातालाई उनीहरूसँग जोड्ने काम मात्र गर्छौं।',
        ],
      },
      {
        heading: 'कसरी कमाउने',
        bullets: [
          'रक्तदान थप्नुहोस्: ३० क्रेडिट, ३ महिनामा एक पटकभन्दा बढी होइन (रक्तदानबीचको सुरक्षित अन्तर)।',
          'पहिचान प्रमाणित गर्नुहोस्: ५०, एक पटक।',
          'परिवारले तपाईंले उनीहरूको अनुरोधमा रगत दिएको पुष्टि गर्छ: थप ५०।',
          'तपाईंको सेयर गरिएको लिङ्कबाट कसैले अनुरोध स्वीकार्छ: २०।',
          'तपाईंले आयोजना गरेको कार्यक्रममा कोही सामेल हुन्छ: प्रति व्यक्ति १०, एउटा कार्यक्रममा बढीमा १०० जनासम्म।',
          'रक्तदान कार्यक्रममा सामेल हुनुहोस्: ५।',
          'तपाईंको सेयर गरिएको लिङ्कबाट कोही कार्यक्रममा सामेल हुन्छ: ५।',
        ],
      },
      {
        heading: 'क्रेडिट कहिले फिर्ता हुन्छ',
        paragraphs: [
          'क्रेडिट जुन कामबाट कमाइयो त्यसैसँग जोडिएको हुन्छ। थपेको रक्तदान मेटाउँदा, अनुरोध छोड्दा, कार्यक्रम छोड्दा, वा कार्यक्रम रद्द वा हटाइँदा सम्बन्धित क्रेडिट हट्छ। नक्कली गतिविधिबाट कमाएको क्रेडिट हटाइन सक्छ र खाता निलम्बन हुन सक्छ।',
        ],
      },
      {
        heading: 'स्तर',
        paragraphs: [
          'तपाईंको दाता स्तर (कांस्य, रजत, स्वर्ण, प्लेटिनम) तपाईंले जम्मा कमाएको क्रेडिटमा आधारित हुन्छ। क्रेडिट साट्दा स्तर कहिल्यै घट्दैन।',
        ],
      },
      {
        heading: 'क्रेडिट साट्ने',
        bullets: [
          'हरेक अफरमा त्यसको मूल्य, सर्त र सीमा देखिन्छ। अफर साझेदारमा निर्भर हुन्छन् र परिवर्तन हुन, सकिन वा अन्त्य हुन सक्छन्।',
          'अफर लिँदा क्रेडिट खर्च हुन्छ र साझेदारलाई देखाउने कोड पाउनुहुन्छ। कोडलाई नगदसँग साट्न मिल्दैन।',
          'छुट वा सेवा साझेदारले दिन्छ र उनीहरूकै सर्त लागू हुन्छ। साझेदारले कोड नमानेमा हामीलाई सम्पर्क गर्नुहोस्।',
        ],
      },
      {
        heading: 'परिवर्तन',
        paragraphs: [
          `क्रेडिट कमाउने तरिका र उपलब्ध अफर हामी परिवर्तन गर्न सक्छौं। प्रश्न: ${CONTACT_EMAIL}।`,
        ],
      },
    ],
  },
};

const byLanguage: Record<string, Record<LegalDoc, Document>> = { en, ne };

export const legalDoc = (doc: LegalDoc, language: string) =>
  (byLanguage[language] ?? en)[doc];

export const isLegalDoc = (v: string | undefined): v is LegalDoc =>
  v === 'terms' || v === 'privacy' || v === 'credits';
