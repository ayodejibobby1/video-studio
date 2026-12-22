# Universal Video Automation Studio — browser frontend

Static public web interface for GitHub Pages. It is derived from the studio's previously verified dashboard, with a browser-only rendering mode. Only the frontend is published here.

Open the GitHub Pages URL, enter a title and brief, then plan an editable storyboard (one scene per line, `Heading | Caption | Visual`), choose a duration and aspect ratio, then select Render video. Keep the tab visible while it records. MP4 is used when the browser supports it; WebM is the fallback. You can upload an optional screen recording and prerecorded narration or music. The result has scene-timed on-screen captions and a downloadable SRT file.

Browser support depends on Canvas captureStream and MediaRecorder. Rendering uses your device, not GitHub Actions. Saved briefs, recordings, audio, and finished exports are stored in IndexedDB on your device and browser profile. They do not sync between devices and may be lost when site data is cleared. Use a trusted browser profile and download finished exports. Do not open multiple Studio tabs while rendering.

The private studio's separate HTTPS URL can be opened via the Private renderer control once the independent backend is hosted. It supports the full server-side engine set and synthesized narration, but this static website does not provide those engines or a server. No passwords, service credentials, private render history, or backend code are included here.

The offline business storyboard planner and illustrated search, website, workflow, funnel, content and analytics scenes do not require an AI service. The separate private renderer is still needed for synthesized speech and the server-side tools.
