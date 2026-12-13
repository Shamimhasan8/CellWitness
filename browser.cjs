const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("fs");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(3500);
    await p.goto(
      process.argv[2] ||
        require("url").pathToFileURL(process.cwd() + "/index.html").href,
    );
    const check = async (id, value) =>
      assert.equal(await p.textContent("#" + id), value);
    await check("issueCount", "7");
    const capture = async (name) => {
      if (!process.argv[2])
        await p.screenshot({ path: name + ".png", fullPage: true });
    };
    await capture("desktop");
    const frames = [];
    async function scene(y, caption) {
      if (process.argv[2]) return;
      await p.evaluate(
        ([y, caption]) => {
          window.scrollTo({ top: y, behavior: "instant" });
          let bar =
            document.getElementById("subtitle") ||
            document.createElement("div");
          bar.id = "subtitle";
          bar.style.cssText =
            "position:fixed;bottom:0;left:0;right:0;background:#092e2a;color:#c7f8de;text-align:center;padding:23px;font:bold 25px Arial;z-index:999";
          bar.textContent = caption;
          document.body.append(bar);
        },
        [y, caption],
      );
      frames.push(await p.screenshot({ type: "jpeg", quality: 93 }));
    }
    await scene(
      0,
      "CellWitness   /   Inspect a fictional survey locally. No account or CSV upload.",
    );
    await scene(
      477,
      "Seven findings. Look at row 4 — spaces can split one group into two.",
    );
    await p.fill("#query", "study_group");
    await scene(
      477,
      "Search by column. Compare the proposed label with the original.",
    );
    await p.click("#applyAll");
    await check("repairCount", "1");
    await scene(
      477,
      "One trim approved. Is lowercase “control” intentional? Leave it for review.",
    );
    await p.click("#toggle");
    await scene(
      475,
      "Show original to check the source. Repairs are disabled in this view.",
    );
    await p.click("#toggle");
    await p.fill("#query", "");
    await scene(
      1600,
      "The history records the cell, both values and the reason.",
    );
    await p.click("#undo");
    await check("issueCount", "7");
    await scene(
      1600,
      "Undo restores the exact input value, including its spaces.",
    );
    await p.click("#applyAll");
    await check("repairCount", "3");
    await scene(
      1600,
      "Approve three trims. Export the CSV and the audit with four open questions.",
    );
    if (frames.length) {
      await p.evaluate(() => document.getElementById("subtitle").remove());
      await capture("review");
      const result = require("child_process").spawnSync(
        require("@ffmpeg-installer/ffmpeg").path,
        [
          "-loglevel",
          "error",
          "-y",
          "-f",
          "image2pipe",
          "-framerate",
          "1/5",
          "-vcodec",
          "mjpeg",
          "-i",
          "-",
          "-vf",
          "fps=25",
          "-pix_fmt",
          "yuv420p",
          "-preset",
          "veryfast",
          "-movflags",
          "+faststart",
          "../CellWitness.mp4",
        ],
        { input: Buffer.concat(frames) },
      );
      if (result.status) throw Error(result.stderr);
    }
    const [d] = await Promise.all([
      p.waitForEvent("download"),
      p.click("#downloadAudit"),
    ]);
    assert.equal(
      JSON.parse(fs.readFileSync(await d.path())).unresolvedIssues.length,
      4,
    );
    await p.setViewportSize({ width: 390, height: 844 });
    await p.click("#demo");
    assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
    await capture("mobile");
    const load = (buffer) =>
      p.setInputFiles("#file", {
        name: "sample.csv",
        mimeType: "text/csv",
        buffer,
      });
    await load(
      Buffer.from(
        "id,name\n" +
          Array.from({ length: 230 }, (_, i) => i + ", label ").join("\n"),
      ),
    );
    await p.waitForSelector('#issueCount:text-is("230")');
    await p.fill("#query", "230");
    await p.getByText("Locate row").click();
    await check("rowPage", "201–230 of 230");
    await load(Buffer.from([255]));
    await p.waitForSelector('#notice:has-text("Cannot load")');
    await check("rowCount", "230");
    assert.deepEqual(errors, []);
    console.log("Browser checks passed", p.url());
  } finally {
    await b.close();
  }
})();
