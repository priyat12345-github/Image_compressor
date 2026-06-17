# Advanced AI-Powered Web Image Compressor

A fully client-side, production-ready web image compressor built with Vanilla JavaScript, HTML5 Canvas, and modern CSS3 (Glassmorphism).

## Features
- **100% Client-Side**: No backend required. All processing is done securely in the user's browser ensuring complete privacy.
- **Batch Processing**: Drag and drop up to 20 images at once and compress them asynchronously.
- **Smart Presets**: Pre-configured profiles for Web, Email, Social Media, Thumbnails, HD, FHD, and 4K.
- **Multi-Format Support**: Reads JPEG, PNG, WebP, GIF, BMP, and can output to JPEG, PNG, or WebP.
- **Before/After Comparison**: Interactive visual slider to compare original vs. compressed quality.
- **ZIP Downloads**: Package all compressed images into a single ZIP file (powered by JSZip).
- **Responsive UI**: Beautiful dark-mode glassmorphism interface that works smoothly on mobile and desktop.
- **Real-Time Statistics**: Monitor original sizes, compressed sizes, and calculate overall data savings instantly.

## Tech Stack
- HTML5
- CSS3 (Variables, Flexbox, Grid)
- Vanilla ES6+ JavaScript
- HTML5 Canvas API (Compression Engine)
- JSZip via CDN
- Phosphor Icons via CDN

## Setup & Running Locally
Since this is a client-side application that relies on external CDNs and local file reading, it's best to run it through a local HTTP server to avoid CORS issues.

1. Ensure you have Node.js installed.
2. In the project directory, run:
   ```bash
   npx serve
   ```
3. Open the provided `http://localhost:3000` link in your browser.

## Testing Instructions
1. Upload images by dragging and dropping them into the designated area, or using the browse button.
2. The images will appear as cards in the gallery.
3. In the left panel, try selecting a **Smart Preset** (e.g., "Web Optimized") or use the custom quality slider.
4. Click **Compress All** or individual "Compress" buttons on the image cards.
5. Watch the progress bar and the saved percentage update.
6. Click the <-> icon on an image card to open the **Before & After slider modal**.
7. Click **Download All (ZIP)** to download all processed images as a single archive.

## Author
Built by AI Assistant.
