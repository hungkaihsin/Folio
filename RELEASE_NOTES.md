# Pageline 0.8.3

- Open PDFs directly from Explorer or Finder and select Pageline as the default PDF app in your operating system. An existing window asks before replacing a document with unsaved changes.
- Type directly on the page and click outside the editor to finish a valid text edit. Save copy includes your latest draft after validation.
- Page previews and font refreshes do less work during repeated edits. Save copy sends the PDF to disk in chunks and replaces the destination only after all bytes are written.

## Windows publisher verification

The Windows installer remains unsigned until a trusted publisher signing identity is configured. Windows can show an unverified publisher warning or block it under security policy. A signed build requires a trusted signing certificate or signing service. [Microsoft signing guidance](https://learn.microsoft.com/en-us/windows/apps/develop/smart-app-control/code-signing-for-smart-app-control).
