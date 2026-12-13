# AudienceGate support

## Getting help

Open an issue in the project repository with the request key pattern involved (not customer data), what you expected and what the panel showed. Support is best effort; there is no service level commitment.

## Common questions

**The panel says the audience is incomplete.** One of the reads failed or returned only part of a list. The "What could not be verified" box names it. Check that the app's scopes were approved at install and that the user has permission to view the request's organisations.

**Recipient domains show as hidden.** The viewer's permissions or the customer's privacy settings hide the email address. The audience count is still shown; the domain check cannot run for that person and the panel says so.

**Posting was refused because the audience changed.** A participant or organisation was added or removed between the check and the post. Review the new audience and post again.

**MCP clients find no site on the consent screen.** A site administrator must turn on "Expose tools to MCP-compatible apps" for AudienceGate under Atlassian Administration, Connected apps.

**A reply written in the native Jira comment box was not checked.** AudienceGate does not intercept that box. Only replies posted through the panel, the Rovo agent or the MCP tools are checked.
