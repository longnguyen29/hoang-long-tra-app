package vn.hoanglong.recorder;

import android.app.*;
import android.content.*;
import android.media.MediaRecorder;
import android.net.Uri;
import android.os.*;
import android.provider.MediaStore;
import java.text.SimpleDateFormat;
import java.util.*;

public class Capture extends Service {
  static final String DIR="Music/HoangLong/";
  static final String STOP="stop";
  static final int LIMIT=1790;
  static long started, audible;
  static int level, revision;
  static String result="";
  final Handler ui=new Handler(Looper.getMainLooper());
  MediaRecorder mic;
  ParcelFileDescriptor fd;
  Uri uri;
  long calledAt;
  String filename,contact,source;
  boolean sync;

  public IBinder onBind(Intent intent){return null;}
  public int onStartCommand(Intent intent,int flags,int id){
    if(intent==null || STOP.equals(intent.getAction())){
      finishClip(); stopSelf(); return START_NOT_STICKY;
    }
    if(started!=0)return START_NOT_STICKY;
    try {
      NotificationManager manager=getSystemService(NotificationManager.class);
      manager.createNotificationChannel(new NotificationChannel("mic","Ghi âm",NotificationManager.IMPORTANCE_LOW));
      PendingIntent open=PendingIntent.getActivity(this,0,new Intent(this,Main.class),PendingIntent.FLAG_IMMUTABLE);
      PendingIntent stop=PendingIntent.getService(this,1,new Intent(this,Capture.class).setAction(STOP),PendingIntent.FLAG_IMMUTABLE);
      startForeground(7,new Notification.Builder(this,"mic").setSmallIcon(android.R.drawable.ic_btn_speak_now)
          .setContentTitle("Hoàng Long · Đang ghi âm").setContentIntent(open).setUsesChronometer(true)
          .setOngoing(true).addAction(new Notification.Action.Builder(android.R.drawable.ic_media_pause,"Dừng và lưu",stop).build()).build());
      ContentValues v=new ContentValues();
      calledAt=System.currentTimeMillis();
      contact=intent.getStringExtra("contact"); source=intent.getStringExtra("source");
      sync=intent.getBooleanExtra("sync",false);
      String stamp=new SimpleDateFormat("yyyyMMdd-HHmmss",Locale.US).format(new Date());
      filename="HL-Sync-"+stamp+".m4a"; v.put(MediaStore.MediaColumns.DISPLAY_NAME,filename);
      v.put("mime_type","audio/mp4"); v.put("relative_path",DIR); v.put("is_pending",1);
      uri=getContentResolver().insert(MediaStore.Audio.Media.EXTERNAL_CONTENT_URI,v);
      if(uri==null)throw new IllegalStateException();
      fd=getContentResolver().openFileDescriptor(uri,"w");
      mic=new MediaRecorder();
      mic.setAudioSource(MediaRecorder.AudioSource.MIC);
      mic.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4);
      mic.setAudioEncoder(MediaRecorder.AudioEncoder.AAC);
      mic.setAudioChannels(1); mic.setAudioSamplingRate(44100); mic.setAudioEncodingBitRate(96000);
      mic.setOutputFile(fd.getFileDescriptor());
      mic.setOnErrorListener((m,what,extra)->{if(m==mic){finishClip();stopSelf();}});
      mic.prepare(); mic.start();
      started=audible=SystemClock.elapsedRealtime(); result=""; revision++;
      ui.post(meter);
      ui.postDelayed(()->{finishClip(); stopSelf();},LIMIT*1000L);
    }catch(Exception e){finishClip(); stopSelf();}
    return START_NOT_STICKY;
  }
  final Runnable meter=new Runnable(){
    public void run(){
      if(mic==null)return;
      try{
        int peak=mic.getMaxAmplitude();
        level=(int)Math.max(0,100+40*Math.log10(Math.max(1,peak)/32768.0));
        if(peak>300)audible=SystemClock.elapsedRealtime();
        ui.postDelayed(this,150);
      }catch(RuntimeException e){finishClip();stopSelf();}
    }
  };
  void finishClip(){
    ui.removeCallbacksAndMessages(null);
    boolean ok=false;
    if(mic!=null){
      try{if(started!=0){mic.stop();ok=true;}}catch(RuntimeException ignored){}
      mic.release();mic=null;
    }
    if(fd!=null){try{fd.close();}catch(Exception ignored){} fd=null;}
    result="Không lưu được. Kiểm tra mic, dung lượng và thử ghi ít nhất 3 giây.";
    if(uri!=null){
      try{
        if(ok){
          ContentValues v=new ContentValues();v.put("is_pending",0);
          if(getContentResolver().update(uri,v,null,null)>0){
            result="Đã lưu trong Music/HoangLong";
            if(sync)SyncJob.enqueue(this,uri,filename,calledAt,contact,source);
          }
        }else getContentResolver().delete(uri,null,null);
      }catch(RuntimeException ignored){}
      uri=null;
    }
    started=0;level=0;revision++;
    stopForeground(STOP_FOREGROUND_REMOVE);
  }
  public void onDestroy(){if(mic!=null||uri!=null)finishClip();super.onDestroy();}
}
