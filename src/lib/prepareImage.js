const prepared=new WeakMap();
// Keep chart labels readable; skip small files, and only keep an optimization if smaller.
export function prepareImage(file) {
  if(!prepared.has(file))prepared.set(file,(async()=>{
    // The server keeps PNG, JPEG and WebP. Any other picture the browser can open (GIF, AVIF, BMP,
    // HEIC on Safari...) is redrawn as WebP or PNG first; documents and SVG are refused.
    const stored=['image/png','image/jpeg','image/webp'].includes(file.type);
    if(!file.type.startsWith('image/')||file.type==='image/svg+xml')throw new Error('Only images can be added here.');
    let bitmap;
    try {
      bitmap=await createImageBitmap(file);
      const scale=Math.min(1,2560/Math.max(bitmap.width,bitmap.height));
      if(!stored){
        const canvas=document.createElement('canvas');canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
        canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
        let blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.92));
        if(!blob||blob.type!=='image/webp')blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
        if(!blob)throw new Error('This image could not be read.');
        const extension=blob.type==='image/webp'?'.webp':'.png';
        return {file:new File([blob],file.name.replace(/\.[^.]+$/,'')+extension,{type:blob.type,lastModified:file.lastModified}),originalSize:file.size};
      }
      if(scale===1&&file.size<1024*1024)return {file,originalSize:file.size};
      const canvas=document.createElement('canvas');canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
      canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.92));
      if(blob&&blob.size<file.size*.9)return {file:new File([blob],file.name.replace(/\.[^.]+$/,'')+'.webp',{type:'image/webp',lastModified:file.lastModified}),originalSize:file.size};
      return {file,originalSize:file.size};
    } catch(error) {
      if(!stored)throw new Error(error?.message==='This image could not be read.'?error.message:'This image format could not be opened. Try PNG, JPEG or WebP.',{cause:error});
      return {file,originalSize:file.size};
    } finally {bitmap?.close();}
  })());
  return prepared.get(file);
}
