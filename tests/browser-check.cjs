/* Optional real-browser acceptance harness. Requires separately available
 * Playwright and Chromium, NOT a runtime dependency of the delivered game.
 * Start python3 -m http.server 8000 in the project root first.
 * Run node tests/browser-check.cjs (or BASE_URL=https://... node ...).
 * Each screenshot is created only after a real locator-based assertion. */
const assert=require("node:assert/strict"), fs=require("node:fs"), path=require("node:path");
const {chromium}=require("playwright");
const root=path.resolve(__dirname,".."), evidence=path.join(root,"evidence");
const base=(process.env.BASE_URL||"http://127.0.0.1:8000").replace(/\/$/,"");
const loc={status:"#status",release:"#release",retry:"#retry",reset:"#reset",next:"#next",gate:id=>`[data-gate="${id}"]`,board:(i,k)=>`[data-board="${i}"][data-angle="${k}"]`};
(async()=>{
 const browser=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH,headless:true}:{headless:true});
 const report={browser:browser.version(),base:process.env.BASE_URL?"deployed test page":"local reference",cases:[]};
 try{
  for(const device of [{name:"1280x720",width:1280,height:720,isMobile:false},{name:"390x844",width:390,height:844,isMobile:true}]){
   const ctx=await browser.newContext({viewport:{width:device.width,height:device.height},isMobile:device.isMobile,hasTouch:device.isMobile,deviceScaleFactor:1});
   const page=await ctx.newPage(), errors=[];page.on("pageerror",e=>errors.push(e.message));
   const click=async s=>{const l=page.locator(s);if(device.isMobile)await l.tap();else await l.click();};
   const state=async name=>{await page.waitForSelector(`#status[data-state="${name}"]`,{timeout:15000});assert.equal(await page.locator(loc.status).getAttribute("data-state"),name);};
   const checkCount=async text=>assert.equal(await page.locator("#sensor-count").innerText(),text);
   const grab=async name=>{const filename=`${device.name}-${name}.png`;await page.screenshot({path:path.join(evidence,filename),fullPage:false});report.cases.push({viewport:device.name,stage:name,screenshot:filename,status:await page.locator(loc.status).innerText(),sensors:await page.locator("#sensor-count").innerText()});};
   await page.goto(base+"/reference/index.html");await state("ready");
   assert.ok(await page.locator("canvas").isVisible());
   assert.ok(await page.locator("#objective").isVisible());
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   if(!device.isMobile){
    await page.locator('[data-board-select="0"]').focus();await page.keyboard.press("ArrowRight");
    assert.equal(await page.locator(loc.board(0,1)).getAttribute("aria-pressed"),"true");await click(loc.reset);
   }
   await grab("P01-prepared");
   await click(loc.release);assert.ok(await page.locator(loc.release).isDisabled());assert.ok(await page.locator(loc.board(0,2)).isDisabled());
   await state("failed");await grab("P01-failure");
   await click(loc.reset);await state("ready");await checkCount("0 / 1");await click(loc.board(0,2));await click(loc.release);
   await state("won");await checkCount("1 / 1");await grab("P02-win");
   await click(loc.next);await state("ready");await click(loc.board(0,1));await click(loc.board(1,2));await click(loc.gate("west"));await click(loc.release);
   await state("failed");await checkCount("2 / 2");assert.match(await page.locator("#notice").innerText(),/未进入开放出口/);await grab("P03-closed-gate");
   await click(loc.retry);await state("ready");assert.equal(await page.locator(loc.board(1,2)).getAttribute("aria-pressed"),"true");await click(loc.gate("east"));await click(loc.release);
   await state("won");await checkCount("2 / 2");await grab("P04-win");
   await click(loc.next);await state("ready");assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await click(loc.board(0,2));await click(loc.board(1,1));await click(loc.board(2,2));await click(loc.gate("west"));await click(loc.release);
   await state("won");await checkCount("3 / 3");const time=await page.locator("#clock").innerText();await grab("P05-win");
   await click(loc.retry);await state("ready");await checkCount("0 / 3");await click(loc.release);await state("won");assert.equal(await page.locator("#clock").innerText(),time);
   await click(loc.reset);await state("ready");await checkCount("0 / 3");assert.equal(await page.locator(loc.board(2,0)).getAttribute("aria-pressed"),"true");
   await grab("P06-reset");
   await page.goto(base+"/starter/index.html");await state("ready");assert.ok(await page.locator("canvas").isVisible());await click(loc.release);assert.match(await page.locator("#notice").innerText(),/起始工程/);await grab("starter-ready");
   assert.deepEqual(errors,[]);await ctx.close();
  }
  fs.writeFileSync(path.join(evidence,"browser-tests.json"),JSON.stringify({...report,result:"PASS"},null,2)+"\n");
  console.log("PASS: real Chromium UI interactions and screenshot cases at both viewports.");
 }catch(e){fs.writeFileSync(path.join(evidence,"browser-tests.json"),JSON.stringify({...report,result:"FAIL",error:String(e)},null,2)+"\n");throw e;}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
