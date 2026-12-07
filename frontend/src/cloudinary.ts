const CLOUD: string = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME; // your Cloudinary cloud name
const PRESET: string = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET; // your unsigned upload preset

export interface UploadResult {
  url: string; // the permanent link to the audio
  duration: number; // length in seconds
}

// Uploads an audio file straight from the browser to Cloudinary
export function uploadAudio(file: File, onProgress: (percent: number) => void): Promise<UploadResult> {
  return new Promise((resolve, reject) => { // wrap the old-style XHR in a promise
    const form = new FormData(); // multipart form, like Postman's form-data
    form.append("file", file); // the audio file itself
    form.append("upload_preset", PRESET); // tells Cloudinary which settings to use
    const xhr = new XMLHttpRequest(); // XHR gives us upload progress events
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${CLOUD}/video/upload`); // Cloudinary stores audio as "video"
    xhr.upload.onprogress = (e) => { // runs repeatedly while uploading
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100)); // report 0-100%
    };
    xhr.onload = () => { // runs when Cloudinary replies
      try { // the reply might not be valid JSON
        const data = JSON.parse(xhr.responseText); // read the reply
        if (xhr.status >= 200 && xhr.status < 300) { // success
          resolve({ url: data.secure_url, duration: Math.round(data.duration ?? 0) }); // return link and length
        } else { // Cloudinary said no
          reject(new Error(data.error?.message ?? "Upload failed")); // pass on its message
        }
      } catch { // reply wasn't JSON
        reject(new Error("Upload failed")); // generic failure
      }
    };
    xhr.onerror = () => reject(new Error("Network error during upload")); // no internet, etc.
    xhr.send(form); // start the upload
  });
}