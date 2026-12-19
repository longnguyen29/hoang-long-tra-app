package vn.hoanglong.recorder;

import android.app.job.*;
import android.content.*;
import android.net.Uri;
import android.os.*;
import org.json.JSONObject;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

public class SyncJob extends JobService {
  static final String API="https://www.hoanglongtra.com/api/recorder";
  static SharedPreferences prefs(Context c){return c.getSharedPreferences("recorder",MODE_PRIVATE);}
  static String key(Context c){return prefs(c).getString("token","");}
  static String state(Context c,String name){return prefs(c).getString("state:"+name,"Chỉ trên máy");}
  static void mark(Context c,String name,String value){
    prefs(c).edit().putString("state:"+name,value).apply();
    new Handler(Looper.getMainLooper()).post(()->Capture.revision++);
  }
  static void enqueue(Context c,Uri uri,String name,long start,String contact,String source){
    SharedPreferences p=prefs(c);
    if(key(c).isEmpty())return;
    int job=p.getInt("seq",0)+1;
    PersistableBundle args=new PersistableBundle();
    args.putString("id",UUID.randomUUID().toString());
    args.putString("uri",uri.toString());args.putString("name",name);
    args.putString("pair",p.getString("pair",""));
    args.putLong("time",start);args.putString("contact",contact);args.putString("source",source);
    p.edit().putInt("seq",job).putInt("job:"+name,job).apply();
    mark(c,name,"Chờ đồng bộ");
    try{
      JobInfo info=new JobInfo.Builder(job,new ComponentName(c,SyncJob.class))
        .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPersisted(true)
        .setBackoffCriteria(30000,JobInfo.BACKOFF_POLICY_EXPONENTIAL).build();
      if(c.getSystemService(JobScheduler.class).schedule(info)==JobScheduler.RESULT_SUCCESS)return;
    }catch(Exception ignored){}
    mark(c,name,"Chưa lên lịch được · nhập tệp trên web");
  }
  static void disconnect(Context c){
    JobScheduler scheduler=c.getSystemService(JobScheduler.class);
    for(JobInfo job:scheduler.getAllPendingJobs())mark(c,job.getExtras().getString("name"),"Đã hủy đồng bộ");
    scheduler.cancelAll();
    prefs(c).edit().remove("token").remove("pair").apply();
  }
  static HttpURLConnection connect(URL url,String method)throws IOException{
    HttpURLConnection h=(HttpURLConnection)url.openConnection();
    h.setConnectTimeout(15000);h.setReadTimeout(310000);h.setInstanceFollowRedirects(false);
    h.setRequestMethod(method);h.setDoOutput(true);h.setUseCaches(false);return h;
  }
  static class Denied extends IOException{}
  static JSONObject api(JSONObject data,String token)throws Exception{
    HttpURLConnection h=connect(new URL(API),"POST");
    try{
      h.setRequestProperty("Content-Type","application/json");
      if(!token.isEmpty())h.setRequestProperty("Authorization","Bearer "+token);
      byte[] body=data.toString().getBytes(StandardCharsets.UTF_8);
      h.setFixedLengthStreamingMode(body.length);
      try(OutputStream out=h.getOutputStream()){out.write(body);}
      int status=h.getResponseCode();
      if(status==401||status==403)throw new Denied();
      if(status!=200)throw new IOException();
      try(BufferedReader in=new BufferedReader(new InputStreamReader(h.getInputStream(),StandardCharsets.UTF_8))){
        StringBuilder text=new StringBuilder();String line;
        while((line=in.readLine())!=null)text.append(line);
        return new JSONObject(text.toString());
      }
    }finally{h.disconnect();}
  }
  void upload(String signed,Uri uri,long size)throws Exception{
    URL u=new URL(signed);
    if(!"https".equals(u.getProtocol())||!"wwhrnbgvlfccriudvhqy.supabase.co".equals(u.getHost())
        ||!u.getPath().startsWith("/storage/v1/object/upload/sign/hl-call-audio/"))throw new IOException();
    HttpURLConnection h=connect(u,"PUT");
    try{
      h.setRequestProperty("Content-Type","audio/mp4");h.setRequestProperty("x-upsert","false");
      h.setFixedLengthStreamingMode(size);
      try(InputStream in=getContentResolver().openInputStream(uri);OutputStream out=h.getOutputStream()){
        byte[] b=new byte[65536];int n;
        while((n=in.read(b))!=-1){
          if(Thread.currentThread().isInterrupted())throw new InterruptedIOException();
          out.write(b,0,n);
        }
      }
      int code=h.getResponseCode();
      if(code/100!=2 && code!=409 && code!=400)throw new IOException();
      // A lost response may leave an existing object. The server checks length before accepting it.
    }finally{h.disconnect();}
  }

  final Map<Integer,Thread> workers=new ConcurrentHashMap<>();
  public boolean onStartJob(JobParameters params){
    Thread thread=new Thread(()->{
      boolean retry=send(params);
      Thread self=Thread.currentThread();
      new Handler(Looper.getMainLooper()).post(()->{
        if(workers.remove(params.getJobId(),self))jobFinished(params,retry);
      });
    });
    workers.put(params.getJobId(),thread);thread.start();return true;
  }
  public boolean onStopJob(JobParameters params){
    Thread t=workers.remove(params.getJobId());if(t!=null)t.interrupt();return true;
  }
  boolean send(JobParameters params){
    PersistableBundle a=params.getExtras();
    String name=a.getString("name"),token=key(this);
    if(token.isEmpty()||!a.getString("pair").equals(prefs(this).getString("pair","")))return false;
    try{
      Uri uri=Uri.parse(a.getString("uri"));
      long size;
      try(ParcelFileDescriptor fd=getContentResolver().openFileDescriptor(uri,"r")){size=fd.getStatSize();}
      if(size<=0)throw new IOException();
      JSONObject body=new JSONObject().put("id",a.getString("id")).put("size",size)
        .put("calledAt",a.getLong("time")).put("contact",a.getString("contact"))
        .put("source",a.getString("source")).put("consent",true);
      mark(this,name,"Đang đồng bộ…");
      JSONObject prep=api(body.put("action","prepare"),token);
      if(prep.has("url")){
        if(Thread.currentThread().isInterrupted()||!token.equals(key(this)))return false;
        upload(prep.getString("url"),uri,size);
      }
      if(Thread.currentThread().isInterrupted()||!token.equals(key(this)))return false;
      mark(this,name,"Đang xử lý AI…");
      String status=prep.optString("status");
      if(!"done".equals(status))status=api(body.put("action","finish"),token).getString("status");
      if("pending".equals(status)){mark(this,name,"Đã lưu · chờ AI thử lại");return true;}
      if(!"done".equals(status)&&!"manual".equals(status))throw new IOException();
      mark(this,name,"done".equals(status)?"Đã đồng bộ và tóm tắt":"Đã lưu · chép lại trên web");
      return false;
    }catch(Denied e){mark(this,name,"Cần ghép lại · nhập tệp này trên web");return false;}
    catch(FileNotFoundException e){mark(this,name,"Không tìm thấy tệp");return false;}
    catch(Exception e){if(!Thread.currentThread().isInterrupted())mark(this,name,"Chờ thử lại khi có mạng");return true;}
  }
}
