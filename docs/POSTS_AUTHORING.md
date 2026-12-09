# Directory Posts (`public/posts`)

Each `<slug>.json` file in `public/posts/` controls a WhatsApp group directory page (`/post.html?id=<slug>`).

## Setting Custom WhatsApp Group Links

Each entry in the `"groups"` array supports its own `"link"` field:

```json
{
  "name": "Algiers Dating Hub",
  "description": "Exclusive dating for premium members in Algiers.",
  "members": "5K+",
  "link": "https://chat.whatsapp.com/GojxbVga1WjJOIxDLD4EYG?s=cl&p=a&iam=2"
}
```

- **Custom group link**: Paste the WhatsApp invite URL in `"link"` — both the **JOIN NOW** button and the **Copy Link** button for that group card will use your link.
- **Default fallback**: Any group left as `"https://vip-redirect.vercel.app"` (or blank) automatically uses the default `JOIN_REDIRECT_LINK` from `src/config.ts`.

## Setting a Custom Social Media Share Preview Image

Every post JSON file includes a `"socialPreviewImage"` field right below `"image"`:

```json
"image": "https://encrypted-tbn0.gstatic.com/...",
"socialPreviewImage": "PASTE_PREVIEW_IMAGE_LINK_HERE",
```

- **To set a social preview image**: Replace `"PASTE_PREVIEW_IMAGE_LINK_HERE"` with your image link (for example `"https://i.postimg.cc/xxxxxxxx/photo.jpg"`).
- **Preview-only behavior**: `"socialPreviewImage"` is used **only** for social media link previews (WhatsApp, Facebook, Telegram, X/Twitter) and will **not** replace `"image"` inside the post or on homepage cards.
- **Unfilled placeholders**: Any file left as `"PASTE_PREVIEW_IMAGE_LINK_HERE"` (or `""`) automatically uses `"image"` until you add a link.
