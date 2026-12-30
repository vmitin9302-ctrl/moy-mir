package org.moymir.pilot;

import android.app.*;
import android.os.*;
import android.net.Uri;
import android.content.*;
import android.content.pm.PackageManager;
import android.view.*;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.util.Locale;

// The WebView can only open signed files in this APK. The school uses the system
// browser, with a separate origin, cookie jar and notification subscription.
public final class LessonActivity extends Activity {
  private static final String ORIGIN="https://appassets.androidplatform.net";
  private WebView view;
  private boolean family;
  private LocalVoice voice;
  private PermissionRequest microphone;
  private ValueCallback<Uri[]> file;
  private static final int MIC=10,NOTICE=11,PHOTO=12;

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    family="org.moymir.family".equals(getPackageName());
    view=new WebView(this);
    WebSettings options=view.getSettings();
    options.setJavaScriptEnabled(true);
    options.setDomStorageEnabled(true);
    options.setAllowFileAccess(false);
    options.setAllowContentAccess(false);
    options.setBlockNetworkLoads(true);
    if(family)options.setMediaPlaybackRequiresUserGesture(false);
    options.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
    options.setGeolocationEnabled(false);
    CookieManager.getInstance().setAcceptThirdPartyCookies(view,false);
    voice=new LocalVoice(this,view);
    view.setWebViewClient(new WebViewClient(){
      @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest req){
        Uri u=req.getUrl();
        if(req.getMethod().equals("GET")&&local(u)){
          String path=u.getEncodedPath();
          if(path==null||"/".equals(path))path="/index.html";
          if(path.matches("/(assets/)?[a-zA-Z0-9_.-]+")&&!path.contains("..")){
            try{
              String mime=mime(path);
              if(mime!=null)return new WebResourceResponse(mime,mime.startsWith("text/")?"UTF-8":null,getAssets().open(path.substring(1)));
            }catch(IOException ignored){}
          }
        }
        return new WebResourceResponse("text/plain","UTF-8",404,"Unavailable",null,new ByteArrayInputStream(new byte[0]));
      }
      @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest request){
        Uri u=request.getUrl();
        if(local(u))return false;
        if(family||!request.isForMainFrame()||!request.hasGesture())return true;
        if("moymir://reminder".equals(u.toString()))configure();
        else if("https".equals(u.getScheme())&&u.getUserInfo()==null&&"/school".equals(u.getEncodedPath())
            &&u.getHost()!=null&&!u.getHost().isEmpty()&&u.getEncodedQuery()==null&&u.getEncodedFragment()==null){
          try{startActivity(new Intent(Intent.ACTION_VIEW,u).addCategory(Intent.CATEGORY_BROWSABLE));}
          catch(ActivityNotFoundException missing){say("Не найден браузер для школьного кабинета");}
        }
        return true;
      }
      @Override public void onPageFinished(WebView v,String url){
        if(v==view&&voice!=null&&local(Uri.parse(url)))voice.connect(ORIGIN);
      }
      @Override public boolean onRenderProcessGone(WebView v,RenderProcessGoneDetail detail){
        // This WebView is no longer usable, including in onPause().
        if(view==v){
          releaseView(true);
          if(!isFinishing()&&!isDestroyed())recreate();
        }
        return true;
      }
    });
    view.setWebChromeClient(new WebChromeClient(){
      private View fullscreen;
      private CustomViewCallback exit;
      @Override public void onShowCustomView(View target,CustomViewCallback callback){
        if(fullscreen!=null){callback.onCustomViewHidden();return;}
        fullscreen=target;
        exit=callback;
        addContentView(target,new ViewGroup.LayoutParams(-1,-1));
        getWindow().getDecorView().setSystemUiVisibility(5894);
      }
      @Override public void onHideCustomView(){
        if(fullscreen==null)return;
        ((ViewGroup)fullscreen.getParent()).removeView(fullscreen);
        fullscreen=null;
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_VISIBLE);
        exit.onCustomViewHidden();
      }
      @Override public void onPermissionRequest(PermissionRequest req){
        if(family){req.deny();return;}
        String[] r=req.getResources();
        if(!local(req.getOrigin())||r.length!=1||!PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r[0])||microphone!=null){
          req.deny();return;
        }
        if(checkSelfPermission("android.permission.RECORD_AUDIO")==PackageManager.PERMISSION_GRANTED)req.grant(r);
        else{
          microphone=req;
          requestPermissions(new String[]{"android.permission.RECORD_AUDIO"},MIC);
        }
      }
      @Override public void onPermissionRequestCanceled(PermissionRequest req){
        if(req==microphone)microphone=null;
      }
      @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> callback,FileChooserParams params){
        if(family)return false;
        if(file!=null)file.onReceiveValue(null);
        file=callback;
        try{
          startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*"),PHOTO);
          return true;
        }catch(ActivityNotFoundException absent){file=null;return false;}
      }
    });
    if(Build.VERSION.SDK_INT>=30){
      view.setOnApplyWindowInsetsListener((v,insets)->{
        android.graphics.Insets safe=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout());
        v.setPadding(safe.left,safe.top,safe.right,safe.bottom);
        return insets;
      });
    }
    setContentView(view);
    int saved=getSharedPreferences(Reminder.CHANNEL,0).getInt("minutes",-1);
    if(!family&&saved>=0)Reminder.schedule(this,saved);
    view.loadUrl(ORIGIN+"/");
  }
  static boolean local(Uri u){
    return "https".equals(u.getScheme())&&"appassets.androidplatform.net".equals(u.getEncodedAuthority());
  }
  static String mime(String path){
    if(path.endsWith(".js"))return "text/javascript";
    if(path.endsWith(".html"))return "text/html";
    if(path.endsWith(".css"))return "text/css";
    if(path.endsWith(".txt"))return "text/plain";
    if(path.endsWith(".bin"))return "application/octet-stream";
    if(path.endsWith(".glb"))return "model/gltf-binary";
    if(path.endsWith(".wasm"))return "application/wasm";
    if(path.endsWith(".webmanifest"))return "application/manifest+json";
    if(path.endsWith(".woff2"))return "font/woff2";
    if(path.endsWith(".webp"))return "image/webp";
    if(path.endsWith(".png"))return "image/png";
    if(path.endsWith(".svg"))return "image/svg+xml";
    return null;
  }
  void say(String s){Toast.makeText(this,s,Toast.LENGTH_LONG).show();}
  void configure(){
    int minutes=getSharedPreferences(Reminder.CHANNEL,0).getInt("minutes",-1);
    String time=minutes<0?"Выключено":String.format(Locale.ROOT,"Около %02d:%02d",minutes/60,minutes%60);
    new AlertDialog.Builder(this).setTitle("Напоминание о занятии").setMessage(time+" · каждый день без звука")
      .setNegativeButton("Закрыть",null).setNeutralButton("Выключить",(d,w)->{Reminder.schedule(this,-1);say("Напоминания выключены");})
      .setPositiveButton("Выбрать время",(d,w)->{
        if(!Reminder.enabled(this)){requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},NOTICE);return;}
        chooseTime();
      }).show();
  }
  void chooseTime(){
    new TimePickerDialog(this,(picker,h,m)->{Reminder.schedule(this,h*60+m);say("Напоминание сохранено");},16,0,true).show();
  }
  @Override public void onRequestPermissionsResult(int id,String[] names,int[] grants){
    boolean allowed=grants.length==1&&grants[0]==PackageManager.PERMISSION_GRANTED;
    if(id==MIC&&microphone!=null){
      if(allowed)microphone.grant(microphone.getResources());else microphone.deny();
      microphone=null;
    }
    if(id==NOTICE){if(allowed)chooseTime();else say("Уведомления выключены");}
  }
  @Override protected void onActivityResult(int request,int result,Intent data){
    if(request==PHOTO&&file!=null){
      Uri u=result==RESULT_OK&&data!=null?data.getData():null;
      file.onReceiveValue(u!=null&&"content".equals(u.getScheme())?new Uri[]{u}:null);
      file=null;
    }
  }
  @Override protected void onPause(){
    if(voice!=null)voice.stop();
    if(view!=null)view.onPause();
    super.onPause();
  }
  @Override protected void onResume(){super.onResume();if(view!=null)view.onResume();}
  @Override public void onBackPressed(){
    if(view==null){moveTaskToBack(true);return;}
    if(family){
      String back="(function(){const dialogs=document.querySelectorAll('dialog[open]');"+
        "const d=dialogs[dialogs.length-1];if(d){d.dispatchEvent(new Event('cancel'));d.close();return true}"+
        "const b=document.querySelector('.sg-menu>button,[aria-label=\"Пауза и настройки\"]')"+
        "||document.querySelector('.sg-top>button,.archipelago>header>button');"+
        "if(b){b.click();return true}return false})()";
      view.evaluateJavascript(back,value->{if(!"true".equals(value))moveTaskToBack(true);});
      return;
    }
    view.evaluateJavascript("(function(){const dlg=document.querySelector('dialog[open]');if(dlg){dlg.dispatchEvent(new Event('cancel'));return true}const b=document.querySelector('[aria-label=\"Пауза и настройки\"]');if(b){b.click();return true}return false})()",value->{if(!"true".equals(value))moveTaskToBack(true);});
  }
  private void releaseView(boolean rendererGone) {
    if(voice!=null){voice.close();voice=null;}
    if(!rendererGone){
      if(file!=null)file.onReceiveValue(null);
      if(microphone!=null)microphone.deny();
    }
    file=null;
    microphone=null;
    WebView previous=view;
    view=null;
    if(previous==null)return;
    if(previous.getParent() instanceof ViewGroup)((ViewGroup)previous.getParent()).removeView(previous);
    previous.destroy();
  }
  @Override protected void onDestroy(){releaseView(false);super.onDestroy();}
}
