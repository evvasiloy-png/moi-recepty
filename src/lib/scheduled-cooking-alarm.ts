/** Prepare the looping alarm during the start gesture, not at timer expiry. */
export class ScheduledCookingAlarm {
  private context:AudioContext|null=null;
  private source:AudioBufferSourceNode|null=null;
  private buffer:AudioBuffer|null=null;
  private generation=0;
  private createContext:()=>AudioContext;
  private onError:()=>void;
  private now:()=>number;
  constructor(createContext:()=>AudioContext,onError:()=>void,now=Date.now){this.createContext=createContext;this.onError=onError;this.now=now;}
  ready(){return this.source!==null&&this.context?.state==='running';}
  stop(){this.generation++;if(this.source){try{this.source.stop();}catch{}this.source.disconnect();this.source=null;}}
  arm(deadline:number){
    this.stop();const generation=this.generation;
    try{
      this.context??=this.createContext();const context=this.context;
      // resume() must be called synchronously by the user's Start/Continue click.
      const resumed=context.resume();
      void resumed.then(()=>{
        if(generation!==this.generation)return;
        if(context.state!=='running'){this.onError();return;}
        if(!this.buffer){
          const rate=context.sampleRate;this.buffer=context.createBuffer(1,rate*3,rate);
          const samples=this.buffer.getChannelData(0);
          for(let i=0;i<samples.length;i++){
            const time=i/rate,pulse=time%0.65;
            const amplitude=pulse<0.36&&time<2.6?0.48*Math.min(1,pulse/0.012,Math.max(0,(0.36-pulse)/0.025)):0;
            samples[i]=amplitude*Math.sin(2*Math.PI*(Math.floor(time/0.65)%2?660:880)*time);
          }
        }
        const source=context.createBufferSource();source.buffer=this.buffer;source.loop=true;
        source.connect(context.destination);this.source=source;
        // Account for time spent resuming the context; preserve the real deadline.
        source.start(context.currentTime+Math.max(0,deadline-this.now())/1000);
      }).catch(()=>{if(generation===this.generation)this.onError();});
    }catch{if(generation===this.generation)this.onError();}
  }
  close(){this.stop();void this.context?.close().catch(()=>{});this.context=null;this.buffer=null;}
}
