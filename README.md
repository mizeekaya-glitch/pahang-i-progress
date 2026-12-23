# Pahang i-Progress

[Public demonstration](https://pahang-i-progress.netlify.app/) · Fictional data only

This independent MSME prototype demonstrates registration, a business plan, cash-flow stress tests and a reviewer PDF. It does not submit an official application or issue credit decisions. Email is preview-only.

## Project handoff

Start from the latest main branch. Compare the current Netlify deployment before changing the site. The original source snapshot is 66ef759 from 23 December 2026. Its three local commits are preserved in the owner's separate Drive archive. Keep commercial materials, personal data, database exports, access codes and credentials out of this repository.

- Serve `public/` for the interface. Run `npm ci` and `node --check netlify/functions/cases.mjs` to check the function setup.
- Use an isolated Netlify project with Postgres and apply the three migrations in filename order before testing saves. Static hosting alone cannot exercise the database.
- Preserve the registration confirmation before the application, draft recovery, mock attachments and separate reviewer snapshot. A recovery code grants access to its record. Use fictional files and never share codes in issues.
- Check mobile and desktop. Save a partial registration, resume in another browser, finish registration, start the application and attach mock records. Check rejection above 1 MB per file or 2 MB total. Verify the saved attachment can be downloaded.
- Test a cash deficit even at high scores. Verify the hold appears in the reviewer view and PDF. Save a later draft and confirm the earlier snapshot stays unchanged.

The existing demo was deployed independently of GitHub. Publishing and live email require separate configuration.
