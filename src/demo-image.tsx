import type {CSSProperties} from 'react';
export default function DemoImage({src,alt,width,height,fill,className}:{src:string;alt:string;width?:number;height?:number;fill?:boolean;className?:string}){
  const style:CSSProperties|undefined=fill?{position:'absolute',inset:0,width:'100%',height:'100%'}:undefined;
  return <img src={src} alt={alt} width={width} height={height} style={style} className={className}/>;
}
