# Bystander annotation

A small web app for the human annotation of the Bystander study. Raters open a link, read the instructions,
answer the items one at a time and download a results file. The interface is in Chinese and English, with a light
and a dark theme. In Chinese, the work objectives, problems and facts are shown in translation with the English
original on demand; the AI-written texts that raters judge are always shown in their original English.

本仓库是 Bystander 研究的人工标注网页。标注者打开链接、阅读说明、逐条作答，最后下载结果文件。界面可在中文和英文之间切换，也可切换浅色和深色。中文界面下，工作目标、问题和事实显示中文译文，可展开英文原文对照；标注者要判断的 AI 文本始终是英文原文。

## What is in the repository

- `src/`: the app (Vite, React, TypeScript). No server and no database.
- `public/data.enc`: the annotation items, encrypted. The app opens them in the browser with an access code that
  raters receive with the link. The code is not in this repository.

Answers are kept in the rater's browser (local storage) and leave it only in the file the rater downloads.
The file holds the rater's code, the answers, the comments and the active time per item.

## For raters

1. Open the link you were given. If the link carries the access code, it is filled in for you.
2. Enter your rater code, choose the part you were asked to do and read the instructions.
3. Answer the items. You can close the page and come back on the same device and browser.
4. On the last item choose "Finish and export", download the file and send it back.

## Running and deploying

```
npm install
npm run dev        # local development
npm run build      # production build in dist/
```

The app is a static site. On Vercel, import the repository as a Vite project with the default settings
(build command `npm run build`, output directory `dist`).

The link for a rater is the site address followed by the rater code and the access code, for example
`https://<site>/#rater=R1&code=XXXX-XXXX-XXXX-XXXX-XXXX`. The part after `#` is read by the page and is not sent to the server.

## Updating the items

`public/data.enc` is produced by a script kept with the study materials, outside this repository. It reads the
sheets that raters would otherwise fill by hand and writes one file encrypted with AES-256-GCM, the key derived from
the access code with PBKDF2-HMAC-SHA256. Layout: `BYS1`, 16 bytes of salt, 12 bytes of nonce, ciphertext
(see `src/data.ts`). Rebuild and redeploy after replacing the file.
