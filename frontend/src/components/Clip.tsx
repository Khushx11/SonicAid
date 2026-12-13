import { useState } from "react";
import { API_BASE } from "../api/client";

export default function Clip() {
  const [message, show] = useState("");
  const [busy, setBusy] = useState(false);
  async function run(file?: File) {
    setBusy(true);
    show("Classifying sound…");
    try {
      let body: ArrayBuffer | undefined;
      if (file) {
        if (!file.size || file.size > 8 * 1024 * 1024) throw Error("Choose audio up to 8 MiB.");
        const ctx = new OfflineAudioContext(1, 80000, 16000);
        const audio = await ctx.decodeAudioData(await file.arrayBuffer());
        if (audio.duration < 5) throw Error("Choose at least five seconds of audio.");
        const source = ctx.createBufferSource();
        source.buffer = audio;
        source.connect(ctx.destination);
        source.start();
        const mono = (await ctx.startRendering()).getChannelData(0);
        const pcm = new DataView(new ArrayBuffer(160000));
        mono.forEach((v,i) => pcm.setInt16(2*i, Math.round(32767*Math.max(-1,Math.min(1,v))),true));
        body = pcm.buffer as ArrayBuffer;
      }
      const response = await fetch(API_BASE + (body ? "/api/classify" : "/api/example"),
        body ? {method:"POST",headers:{"Content-Type":"application/octet-stream"},body} : {cache:"no-store"});
      if (!response.ok) throw Error(response.status === 422 ? "Check that the clip is audible." : "Classifier unavailable. Retry shortly.");
      const result = await response.json();
      show(result.label+" · "+(100*result.score).toFixed(1)+"% model score");
    } catch (e) { show(e instanceof Error ? e.message : "Cannot read audio."); }
    finally { setBusy(false); }
  }
  return <section className="card" style={{padding:"1rem",marginBottom:16}}>
    <h2>Classify five seconds</h2>
    <p>ESC-10 estimates environmental sounds. Microphone audio or the first five seconds of a selected clip go to the server. Avoid sensitive recordings.</p>
    <div style={{display:"flex",gap:16,flexWrap:"wrap",marginTop:12}}>
      <button type="button" disabled={busy} onClick={()=>run()} style={{padding:"6px 12px",background:"#bbf7d0",color:"#123",borderRadius:6}}>Try dog bark</button>
      <label>Audio file <input type="file" accept="audio/*" disabled={busy} onChange={e=>{
        const file=e.target.files?.[0]; e.target.value=""; if(file) run(file);
      }}/></label>
      <strong role="status">{message}</strong>
    </div>
  </section>;
}
