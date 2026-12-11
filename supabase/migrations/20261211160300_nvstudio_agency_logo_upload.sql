begin;
alter table public.nvstudio_agencies
  drop constraint nvstudio_agencies_logo_url_check,
  add constraint nvstudio_agencies_logo_url_check check (
    logo_url = ''
    or (char_length(logo_url) <= 2048 and logo_url ~* '^https://[^[:space:]]+$')
    or (char_length(logo_url) <= 98304 and logo_url ~ '^data:image/webp;base64,([A-Za-z0-9+/]{4})*([A-Za-z0-9+/]{4}|[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)$')
  );
commit;
