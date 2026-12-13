create or replace function public.redact_spam_inquiry()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'spam' and old.status <> 'spam' then
    delete from public.contact_attachments where inquiry_id = new.id;
    delete from public.contact_inquiry_events where inquiry_id = new.id;
    update public.contact_inquiries
    set name = '[redacted]', email = 'redacted@invalid', organization = null,
        phone = null, country = null, subject = '[redacted]', message = '[redacted]',
        extra = '{}'::jsonb, ip_hash = null, retention_until = current_date
    where id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists contact_inquiry_spam_redact on public.contact_inquiries;
create trigger contact_inquiry_spam_redact
after update of status on public.contact_inquiries
for each row execute function public.redact_spam_inquiry();

create or replace function public.purge_expired_contact_inquiries()
returns void language sql security definer set search_path = '' as $$
  delete from public.contact_inquiries
  where retention_until is not null and retention_until < current_date;
$$;
revoke all on function public.purge_expired_contact_inquiries() from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('purge-expired-contact-inquiries', '15 3 * * *', 'select public.purge_expired_contact_inquiries()');
  end if;
exception when others then
  raise notice 'pg_cron schedule skipped: %', sqlerrm;
end $$;
