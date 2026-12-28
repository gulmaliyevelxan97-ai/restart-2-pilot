-- Semantics-preserving initplan optimization for exact audited policies.
set local lock_timeout='3s';
alter policy "booking_visibility" on public."restart_bookings" using (((restart_private.school_role() IS NOT NULL) AND ((user_id = (select auth.uid())) OR (restart_private.school_role() = 'admin'::text) OR ((restart_private.school_role() = 'instructor'::text) AND (EXISTS ( SELECT 1
   FROM restart_class_sessions s
  WHERE ((s.id = restart_bookings.session_id) AND (s.instructor_id = (select auth.uid())))))))));
alter policy "create_class" on public."restart_class_sessions" with check (((restart_private.school_role() = ANY (ARRAY['admin'::text, 'instructor'::text])) AND (instructor_id = (select auth.uid()))));
alter policy "manage_class" on public."restart_class_sessions" using (((restart_private.school_role() = 'admin'::text) OR ((restart_private.school_role() = 'instructor'::text) AND (instructor_id = (select auth.uid()))))) with check (((restart_private.school_role() = 'admin'::text) OR ((restart_private.school_role() = 'instructor'::text) AND (instructor_id = (select auth.uid())))));
alter policy "enroll_read" on public."restart_enrollments" using ((restart_private.school_member() AND ((user_id = (select auth.uid())) OR (EXISTS ( SELECT 1
   FROM restart_programs p
  WHERE ((p.id = restart_enrollments.program_id) AND (p.instructor_id = (select auth.uid())) AND (restart_private.school_role() = 'instructor'::text)))))));
alter policy "progress_add" on public."restart_lesson_progress" with check ((restart_private.school_member() AND (user_id = (select auth.uid())) AND (EXISTS ( SELECT 1
   FROM (((restart_lessons l
     JOIN restart_modules m ON ((m.id = l.module_id)))
     JOIN restart_enrollments e ON (((e.program_id = m.program_id) AND (e.user_id = (select auth.uid())))))
     JOIN restart_programs p ON (((p.id = e.program_id) AND (p.status = 'published'::text))))
  WHERE (l.id = restart_lesson_progress.lesson_id)))));
alter policy "progress_read" on public."restart_lesson_progress" using ((restart_private.school_member() AND (user_id = (select auth.uid()))));
alter policy "programs_create" on public."restart_programs" with check (((restart_private.school_role() = 'admin'::text) OR ((restart_private.school_role() = 'instructor'::text) AND (instructor_id = (select auth.uid())) AND (status = 'draft'::text))));
alter policy "programs_edit" on public."restart_programs" using (restart_private.program_access(id, true)) with check (((restart_private.school_role() = 'admin'::text) OR ((restart_private.school_role() = 'instructor'::text) AND (instructor_id = (select auth.uid())) AND (status = 'draft'::text))));
alter policy "programs_read" on public."restart_programs" using (((restart_private.school_role() = 'admin'::text) OR ((restart_private.school_role() = 'instructor'::text) AND (instructor_id = (select auth.uid()))) OR restart_private.program_access(id, false)));
alter policy "roles_read" on public."restart_school_roles" using ((restart_private.school_member() AND ((user_id = (select auth.uid())) OR (restart_private.school_role() = 'admin'::text))));
alter policy "retreat_notes_own" on public."restart_retreat_private_notes" using (((( SELECT auth.uid() AS uid) = user_id) AND ((select COALESCE((auth.jwt() ->> 'is_anonymous'::text), 'false'::text)) <> 'true'::text))) with check (((( SELECT auth.uid() AS uid) = user_id) AND ((select COALESCE((auth.jwt() ->> 'is_anonymous'::text), 'false'::text)) <> 'true'::text) AND (EXISTS ( SELECT 1
   FROM restart_retreat_members m
  WHERE ((m.cohort_id = restart_retreat_private_notes.cohort_id) AND (m.user_id = ( SELECT auth.uid() AS uid)) AND (m.role = 'participant'::text))))));
