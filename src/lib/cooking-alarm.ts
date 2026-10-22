type Player={loop:boolean;currentTime:number;play:()=>Promise<void>;pause:()=>void};
/** Reuse the player first played by a user gesture; cancel obsolete play requests. */
export class CookingAlarm {
  private generation=0;
  private timeout:ReturnType<typeof setTimeout>|null=null;
  private player:Player;
  private onError:()=>void;
  constructor(player:Player,onError:()=>void){this.player=player;this.onError=onError;}
  stop(){
    this.generation++;
    if(this.timeout!==null)clearTimeout(this.timeout);
    this.timeout=null;this.player.pause();this.player.currentTime=0;
  }
  play(previewMilliseconds?:number){
    this.stop();const generation=this.generation;this.player.loop=previewMilliseconds===undefined;
    try{
      const playing=this.player.play();
      void playing.then(()=>{
        if(generation!==this.generation)return;
        if(previewMilliseconds!==undefined)this.timeout=setTimeout(()=>this.stop(),previewMilliseconds);
      }).catch(()=>{if(generation===this.generation)this.onError();});
    }catch{if(generation===this.generation)this.onError();}
  }
}
