alter table public.form_video_requests add column delivery_method text not null default 'app' check (delivery_method in ('app','imessage'));
comment on column public.form_video_requests.delivery_method is 'How the coach wants the requested form videos delivered; existing storage permissions remain unchanged.';
