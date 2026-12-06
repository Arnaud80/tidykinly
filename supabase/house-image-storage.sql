-- ARCHIVE: retired in 0.13.0; not loaded by local seeds. Retained for migration tests/history.
-- No client object policies: all reads are short-lived server-authorized signed URLs.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('house-images','house-images',false,2097152,array['image/png'])
on conflict(id) do update set public=false,file_size_limit=2097152,allowed_mime_types=array['image/png'];
