
-- READ: any authenticated user can read from these buckets (signed/authorized URLs will still work)
CREATE POLICY "Authenticated read audio" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'audio');
CREATE POLICY "Authenticated read covers" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'covers');
CREATE POLICY "Authenticated read banners" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'banners');
CREATE POLICY "Authenticated read avatars" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'avatars');

-- ADMIN write access on catalog buckets
CREATE POLICY "Admins manage audio" ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'audio' AND public.has_role(auth.uid(), 'admin'))
  WITH CHECK (bucket_id = 'audio' AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins manage covers" ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'covers' AND public.has_role(auth.uid(), 'admin'))
  WITH CHECK (bucket_id = 'covers' AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins manage banners" ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'banners' AND public.has_role(auth.uid(), 'admin'))
  WITH CHECK (bucket_id = 'banners' AND public.has_role(auth.uid(), 'admin'));

-- USER-owned avatar: file path must start with the user's uid folder
CREATE POLICY "Users manage own avatar" ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1])
  WITH CHECK (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);
