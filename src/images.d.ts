declare module '*.png' {
  const value: any;
  export default value;
}

declare module '*.jpg' {
  const value: any;
  export default value;
}

declare module '*.jpeg' {
  const value: any;
  export default value;
}

declare module '*.gif' {
  const value: any;
  export default value;
}

// Add declarations for audio/MIDI files
declare module '*.mp3' {
    const src: string;
    export default src;
}

declare module '*.mid' {
    const src: string;
    export default src;
} 