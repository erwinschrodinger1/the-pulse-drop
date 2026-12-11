-- Removes everything demo-seed.sql created. Deleting the demo accounts cascades to their
-- profiles, requests (and alerts), drives, attendance, donations and credits, the same way
-- account deletion works in the app. Then remove the requisition images with:
--   npx supabase storage rm --remote --recursive ss:///requisitions/de000000-0000-4000-8000-000000000002 ss:///requisitions/de000000-0000-4000-8000-000000000003

begin;

delete from auth.users where email like 'demo.%@thepulsedrop.nirjalbhurtel.com.np';

commit;
