package org.moymir.pilot;

import android.content.Context;
import android.speech.tts.*;
import android.os.Bundle;
import android.webkit.*;
import android.net.Uri;
import org.json.*;
import java.util.*;

final class LocalVoice {
  private final WebView view;
  private TextToSpeech synth;
  private WebMessagePort port;
  private final UtteranceScope speech=new UtteranceScope();
  private final Map<String,Voice> voices=new TreeMap<>();

  LocalVoice(Context c,WebView v) {
    view=v;
    synth=new TextToSpeech(c,status->view.post(()->{
      if(status!=TextToSpeech.SUCCESS||synth==null||synth.getVoices()==null)return;
      for(Voice voice:synth.getVoices()){
        if(!voice.isNetworkConnectionRequired()&&voice.getLocale().getLanguage().equals("ru")
           &&!voice.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED))
          voices.put(voice.getName(),voice);
      }
      synth.setOnUtteranceProgressListener(new UtteranceProgressListener(){
        public void onStart(String id){event("start",id,0);}
        public void onDone(String id){event("end",id,0);}
        @Override public void onStop(String id,boolean interrupted){event("error",id,0);}
        public void onError(String id){event("error",id,0);}
        public void onRangeStart(String id,int start,int end,int frame){event("word",id,start);}
      });
      advertise();
    }));
  }
  void connect(String origin){
    stop();
    if(port!=null)port.close();
    WebMessagePort[] pair=view.createWebMessageChannel();
    port=pair[0];
    port.setWebMessageCallback(new WebMessagePort.WebMessageCallback(){
      @Override public void onMessage(WebMessagePort sender,WebMessage msg){
        if(port!=sender||synth==null)return;
        String data=msg.getData();
        if(data==null||data.length()>6000)return;
        if("cancel".equals(data)){stop();return;}
        try{
          JSONObject request=new JSONObject(data);
          String id=request.getString("id");
          String text=request.getString("text");
          Voice voice=voices.get(request.getString("voice"));
          if(!id.matches("[0-9]{1,12}"))return;
          stop();
          id=speech.begin(id);
          if(voice==null||text.length()>1500){event("error",id,0);return;}
          if(synth.setVoice(voice)!=TextToSpeech.SUCCESS){event("error",id,0);return;}
          synth.setSpeechRate((float)Math.max(.4,Math.min(1.6,request.optDouble("rate",1))));
          Bundle options=new Bundle();
          options.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME,(float)Math.max(0,Math.min(1,request.optDouble("volume",.7))));
          if(synth.speak(text,TextToSpeech.QUEUE_FLUSH,options,id)==TextToSpeech.ERROR)event("error",id,0);
        }catch(JSONException ignored){}
      }
    });
    view.postWebMessage(new WebMessage("mm-local-voice",new WebMessagePort[]{pair[1]}),Uri.parse(origin));
    advertise();
  }
  void advertise(){if(port!=null)port.postMessage(new WebMessage(new JSONArray(voices.keySet()).toString()));}
  void event(String type,String id,int start){
    view.post(()->{
      String pageId=speech.resolve(id,"end".equals(type)||"error".equals(type));
      if(port!=null&&pageId!=null)port.postMessage(new WebMessage(type+" "+pageId+" "+start));
    });
  }
  void stop(){
    String pageId=speech.cancel();
    if(synth!=null)synth.stop();
    if(port!=null&&pageId!=null)port.postMessage(new WebMessage("error "+pageId+" 0"));
  }
  void close(){
    if(port!=null){port.close();port=null;}
    stop();
    if(synth!=null){synth.shutdown();synth=null;}
  }
}
