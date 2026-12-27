# Pending changes to the privacy policy

What the app stores in the browser that the published privacy policy does not list yet. The policy lives in the
database, not in this repository. Delete an entry once a published version covers it, and this file with the last one.

## Install dialog

Found missing in version 4 of the privacy policy, December 2026.

| Key | Where | Section of the policy | What it holds | How long it stays |
|---|---|---|---|---|
| `installNeverAsk` | localStorage | 8.2 | `true` after the user ticks "Don't ask again" or taps "I've added it". Without that there is no entry. | Until the user unticks the box while the dialog is still open, or clears the site's data. Logging out keeps it, because it belongs to the device. |
| `installAskedAt` | sessionStorage | 8.3 | The time the install dialog was last opened, in milliseconds, so it is offered once per visit. | Until the tab is closed. |

Neither value is sent to the server or shared with anyone. Both only remember a choice about the dialog. The dialog
also reads the browser's user agent, touch support and language to show the right steps, and it does not store them.
On Android it asks the browser whether Monexa is already installed, and it does not store the answer either.

To do in the session that updates the policy:

- Add both keys to sections 8.2 and 8.3, in English and Macedonian.
- Check two claims of the policy against them: 8.2 and 8.4 say that everything stored is strictly necessary and that no
  consent banner is needed for that reason, and 8.4 lists what stays after logging out.
- Decide whether users have to accept the new version again or only be told about it.
