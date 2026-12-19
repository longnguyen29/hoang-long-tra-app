package vn.hoanglong.recorder;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.*;
import android.provider.MediaStore;
import android.view.*;
import android.widget.*;
import java.util.Locale;

public class Main extends Activity {
  final Handler ui=new Handler(Looper.getMainLooper());
  final int green=0xff164c39, red=0xffaa392a;
  LinearLayout root,list;
  TextView time,hint;
  ProgressBar meter;
  Button record,pair;
  EditText contact;
  Spinner source;
  LinearLayout options;
  void pairPhone(){
    if(!SyncJob.key(this).isEmpty()){
      new AlertDialog.Builder(this).setMessage("Dừng gửi và hủy các lượt chờ trên máy này? Để thu hồi quyền, chọn Ngắt kết nối trên web.")
        .setNegativeButton("Giữ",null).setPositiveButton("Dừng",(d,w)->{SyncJob.disconnect(this);consent.setChecked(false);revision=-1;}).show();
      return;
    }
    EditText input=new EditText(this);input.setHint("Mã 16 ký tự");input.setSingleLine();
    input.setInputType(android.text.InputType.TYPE_CLASS_TEXT|android.text.InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD);
    new AlertDialog.Builder(this).setTitle("Ghép máy").setMessage("Trên web vào Cuộc gọi → Ghép Android → Tạo mã. Chỉ dùng mã từ tài khoản của bạn. Bản ghi mới sẽ tự gửi qua Wi-Fi hoặc dữ liệu di động.")
      .setView(input).setNegativeButton("Hủy",null).setPositiveButton("Kết nối",(d,w)->{
        String code=input.getText().toString().trim().replace("-","").replace(" ","").toLowerCase(Locale.US);
        if(!code.matches("[0-9a-f]{16}")){toast("Kiểm tra lại mã 16 ký tự.");return;}
        pair.setEnabled(false);record.setEnabled(false);
        new Thread(()->{
          try{
            String token=SyncJob.api(new org.json.JSONObject().put("action","claim").put("code",code),"").getString("token");
            SyncJob.prefs(this).edit().putString("token",token).putString("pair",java.util.UUID.randomUUID().toString()).commit();
            runOnUiThread(()->{consent.setChecked(false);revision=-1;toast("Đã ghép máy.");});
          }catch(Exception e){runOnUiThread(()->toast("Kiểm tra mạng và tạo mã mới trên web."));}
          finally{runOnUiThread(()->{pair.setEnabled(true);record.setEnabled(true);});}
        }).start();
      }).show();
  }
  CheckBox consent;
  int revision=-1;
  
  int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
  LinearLayout box(){LinearLayout b=new LinearLayout(this);b.setOrientation(LinearLayout.VERTICAL);return b;}
  TextView label(LinearLayout p,String s,int size){
    TextView t=new TextView(this);t.setText(s);t.setTextColor(green);t.setTextSize(size);
    t.setPadding(0,dp(8),0,dp(8));p.addView(t);return t;
  }
  Button button(LinearLayout p,String s,View.OnClickListener click){
    Button b=new Button(this);b.setText(s);b.setTextColor(green);b.setAllCaps(false);
    b.setOnClickListener(click);p.addView(b);return b;
  }
  public void onCreate(Bundle state){
    super.onCreate(state);
    ScrollView scroll=new ScrollView(this);root=box();scroll.addView(root);
    root.setPadding(dp(22),dp(28),dp(22),dp(40));setContentView(scroll);
    label(root,"TRÀ HOÀNG LONG    /    GHI ÂM",13).setLetterSpacing(.08f);
    label(root,"Cuộc trò chuyện",30).setTypeface(Typeface.SERIF);
    label(root,"Bật loa ngoài trên iPhone. Đặt hai máy cách nhau khoảng 25 cm và thử trước khi gọi.",15);
    options=box();root.addView(options);
    pair=button(options,"Ghép Android",v->pairPhone());
    contact=new EditText(this);contact.setSingleLine();contact.setHint("Tên khách hoặc công ty (tuỳ chọn)");options.addView(contact);
    source=new Spinner(this);
    source.setAdapter(new ArrayAdapter<String>(this,android.R.layout.simple_spinner_dropdown_item,new String[]{"Zalo","Điện thoại","Gặp trực tiếp","Khác"}));options.addView(source);
    time=label(root,"00:00",54); time.setGravity(Gravity.CENTER);time.setTypeface(Typeface.MONOSPACE);
    meter=new ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal);
    root.addView(meter,-1,dp(12));
    hint=label(root,"",14);
    consent=new CheckBox(this);consent.setText("Mọi người đã đồng ý ghi âm");root.addView(consent);
    record=button(root,"Bắt đầu ghi",v->toggle());
    record.setTextSize(20);record.setTextColor(Color.WHITE);record.setMinHeight(dp(72));
    label(root,"Tự dừng sau 29 phút 50 giây. Bản ghi nằm trong thư mục nhạc của máy. Chỉ chia sẻ khi được phép.",13);
    label(root,"Bản ghi trên máy",23).setTypeface(Typeface.SERIF);
    list=box();root.addView(list);
    button(root,"Mở Cuộc gọi · Hoàng Long",v->launch(new Intent(Intent.ACTION_VIEW,Uri.parse("https://www.hoanglongtra.com/admin/conversations"))));
  }
  void launch(Intent i){
    try{startActivity(i);}catch(ActivityNotFoundException e){toast("Không có ứng dụng phù hợp.");}
  }
  void toast(String s){Toast.makeText(this,s,Toast.LENGTH_LONG).show();}
  void toggle(){
    if(Capture.started!=0){stopService(new Intent(this,Capture.class));return;}
    if(!consent.isChecked()){toast("Vui lòng xác nhận sự đồng ý trước khi ghi.");return;}
    if(checkSelfPermission(Manifest.permission.RECORD_AUDIO)!=PackageManager.PERMISSION_GRANTED){
      requestPermissions(Build.VERSION.SDK_INT>=33?new String[]{Manifest.permission.RECORD_AUDIO,Manifest.permission.POST_NOTIFICATIONS}:new String[]{Manifest.permission.RECORD_AUDIO},8);
      return;
    }
    try{
      record.setEnabled(false);
      startForegroundService(new Intent(this,Capture.class)
        .putExtra("sync",!SyncJob.key(this).isEmpty()).putExtra("contact",contact.getText().toString().trim())
        .putExtra("source",source.getSelectedItem().toString()));
      ui.postDelayed(()->{record.setEnabled(true);},1000);
    }catch(RuntimeException e){record.setEnabled(true);toast("Không mở được mic.");}
  }
  public void onRequestPermissionsResult(int request,String[] permissions,int[] results){
    super.onRequestPermissionsResult(request,permissions,results);
    if(request==8 && results.length>0 && results[0]==PackageManager.PERMISSION_GRANTED)toggle();
    else toast("Cần quyền mic để ghi âm.");
  }
  public void onResume(){super.onResume();revision=-1;ui.post(tick);}
  public void onPause(){ui.removeCallbacks(tick);super.onPause();}
  final Runnable tick=new Runnable(){
    public void run(){
      boolean active=Capture.started!=0;
      long now=SystemClock.elapsedRealtime();
      int seconds=active?(int)((now-Capture.started)/1000):0;
      time.setText(String.format(Locale.US,"%02d:%02d",seconds/60,seconds%60));
      meter.setProgress(Capture.level);
      hint.setText(active?(now-Capture.audible>15000?"Âm thanh rất nhỏ · kiểm tra loa và mic":"Đang ghi · kiểm tra mức âm thanh"):
          (Capture.result.isEmpty()?"Sẵn sàng · AAC 96 kb/giây":Capture.result));
      if(revision!=Capture.revision){
        revision=Capture.revision;
        boolean paired=!SyncJob.key(this).isEmpty();
        pair.setText(paired?"Đã ghép · Dừng đồng bộ":"Ghép Android để tự đồng bộ");
        consent.setText(paired?"Mọi người đồng ý ghi âm, lưu lên Hoàng Long và xử lý bằng OpenAI":"Mọi người đã đồng ý ghi âm trên máy");
        options.setVisibility(active?View.GONE:View.VISIBLE);
        if(active)contact.setText("");
        if(!active && !consent.isEnabled())consent.setChecked(false);
        consent.setEnabled(!active);
        if(active||!consent.isEnabled())consent.setChecked(active);
        record.setText(active?"Dừng và lưu":"Bắt đầu ghi");
        GradientDrawable bg=new GradientDrawable();bg.setColor(active?red:green);bg.setCornerRadius(dp(20));record.setBackground(bg);
        if(active)getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        list.setVisibility(active?View.GONE:View.VISIBLE);
        if(!active)refresh();
      }
      ui.postDelayed(this,200);
    }
  };
  void refresh(){
    list.removeAllViews();
    Uri base=MediaStore.Audio.Media.EXTERNAL_CONTENT_URI;
    try(Cursor c=getContentResolver().query(base,new String[]{"_id","_display_name","_size"},
        "relative_path=? AND is_pending=0",new String[]{Capture.DIR},"date_added DESC")){
      while(c!=null && c.moveToNext()){
        Uri u=ContentUris.withAppendedId(base,c.getLong(0));
        String name=c.getString(1);
        if(!name.startsWith("HL-"))continue;
        label(list,name+String.format(Locale.US,"   %.1f MB",c.getLong(2)/1000000.0),15);
        label(list,SyncJob.state(this,name),13);
        LinearLayout row=new LinearLayout(this);list.addView(row);
        button(row,"Nghe",v->launch(new Intent(Intent.ACTION_VIEW).setDataAndType(u,"audio/mp4").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)));
        button(row,"Chia sẻ",v->{
          Intent send=new Intent(Intent.ACTION_SEND).setType("audio/mp4").putExtra(Intent.EXTRA_STREAM,u);
          send.setClipData(ClipData.newRawUri(name,u));send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
          launch(Intent.createChooser(send,"Lưu lên Drive hoặc chia sẻ"));
        });
        button(row,"Xóa",v->new AlertDialog.Builder(this).setMessage("Xóa bản trên máy? Lượt gửi đang chờ sẽ mất. Bản trên web vẫn được giữ. "+name)
            .setNegativeButton("Hủy",null).setPositiveButton("Xóa",(d,w)->{
              try{getContentResolver().delete(u,null,null);refresh();}catch(Exception e){toast("Không xóa được.");}
            }).show());
      }
      if(list.getChildCount()==0)label(list,"Chưa có bản ghi.",15);
    }catch(Exception e){label(list,"Mở Music/HoangLong trong ứng dụng Tệp.",15);}
  }
}
