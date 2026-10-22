export function isRecipeAudio(url:string):boolean { return /\.(?:mp3|m4a|wav|flac|ogg|audio-webm)(?:[?#]|$)/i.test(url); }
