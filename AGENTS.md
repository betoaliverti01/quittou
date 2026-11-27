<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- All finance data lives in the database scoped by household_id and is read/written only through the shared QuittouProvider (src/lib/quittou.tsx), which refreshes on realtime changes; pages never hold their own copies, so both members always see the same numbers.
- Access is enforced by RLS via the is_member()/shares_household() security-definer helpers; multi-step membership changes (create space, invite, accept, leave, remove) go through security-definer RPCs so the 2-member limit and invite validity are checked server-side.
- Avatars live in a private storage bucket under <user_id>/ and are shown via signed URLs; profiles.photo_url stores the storage path, never image data.
- Public pages (landing, login, cadastro, recuperar-senha, reset-password, convite) are top-level routes; the app lives under /app inside the _authenticated gate, and its layout (_authenticated/app/route.tsx) mounts QuittouProvider + AppShell so pages never duplicate chrome.
- Each debt stores its own strategic_axis (source of truth for all 50/30/20 math); a category's strategic_group only pre-selects the axis for new debts, so editing a category never changes saved debts.
