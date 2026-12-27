-- Gör ett konto till det som driver appen. Kör i Supabase under SQL Editor.
-- Byt DITT-KONTO-ID mot kontots id. docs/SETUP.md säger hur du hittar det.
-- Använd inte e-postadressen för att hitta kontot. Den är inte kontrollerad, så någon annan kan ha registrerat den.
insert into private.app_runners (user_id) values ('DITT-KONTO-ID');
