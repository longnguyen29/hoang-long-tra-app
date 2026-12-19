export const clientId = process.env.NEXT_PUBLIC_CALLS_GOOGLE_CLIENT_ID;
const driveError = () => Error("Không truy cập được Drive. Kiểm tra tài khoản, quyền và kết nối.");
export function authorize() {
  return new Promise((resolve,reject)=>{
    const oauth=window.google?.accounts?.oauth2;
    if (!oauth || !clientId) return reject(Error("Chưa kết nối được Google. Kiểm tra cấu hình hoặc tải lại."));
    const client=oauth.initTokenClient({
      client_id:clientId, scope:"https://www.googleapis.com/auth/drive.file",
      include_granted_scopes:false,
      callback:r=>r.access_token?resolve({Authorization:"Bearer "+r.access_token}):reject(driveError()),
      error_callback:()=>reject(driveError())
    });
    client.requestAccessToken();
  });
}

export async function archive(file) {
  const headers=await authorize();
  const type=file.type.split(";")[0] || "application/octet-stream";
  const suffix=file.name.split(".").pop().replace(/[^a-z0-9]/gi,"").slice(-6);
  const res=await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id",{
    method:"POST", headers:{...headers,"Content-Type":"application/json","X-Upload-Content-Type":type},
    body:JSON.stringify({name:"HL-Call-"+new Date().toISOString()+"."+suffix,mimeType:type})
  });
  const location=res.headers.get("Location");
  if (!res.ok || !location || new URL(location).origin!=="https://www.googleapis.com") throw driveError();
  const result=await fetch(location,{method:"PUT",headers:{"Content-Type":type},body:file});
  if (!result.ok) throw driveError();
  const {id}=await result.json();
  if (!id) throw driveError();
  return id;
}

export async function retrieve(id) {
  const headers=await authorize();
  const res=await fetch("https://www.googleapis.com/drive/v3/files/"+encodeURIComponent(id)+"?alt=media",{headers,cache:"no-store"});
  if (!res.ok) throw driveError();
  return res.blob();
}
