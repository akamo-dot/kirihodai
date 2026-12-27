const http = require("http"),
  fs = require("fs"),
  path = require("path");
http
  .createServer((req, res) => {
    const file =
      new URL(req.url, "http://localhost").pathname.slice(1) || "index.html";
    if (
      !/^(?:city\/|public\/(?:interiors(?:\/layers)?|art(?:\/masters)?|audio(?:\/(?:beam|katana))?)\/)?[\w-]+\.(html|css|js|json|webmanifest|ttf|svg|png|webp|wav|mp3|m4a)$/.test(
        file,
      ) ||
      !fs.existsSync(path.join(__dirname, file))
    ) {
      res.writeHead(404);
      return res.end();
    }
    res.setHeader(
      "Content-Type",
      {
        svg:"image/svg+xml",html: "text/html",
        css: "text/css",
        js: "text/javascript",
        json: "application/json",
        webmanifest: "application/manifest+json",
        ttf: "font/ttf",
        png: "image/png",
        webp: "image/webp",
        wav: "audio/wav",
        mp3: "audio/mpeg",
        m4a: "audio/mp4",
      }[file.split(".")[1]],
    );
    fs.createReadStream(path.join(__dirname, file)).pipe(res);
  })
  .listen(4178, "127.0.0.1", () => console.log("http://127.0.0.1:4178/"));
