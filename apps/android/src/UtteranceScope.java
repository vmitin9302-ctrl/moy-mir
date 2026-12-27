package org.moymir.pilot;

// A page can restart its JS counter at 1 after reload. Use a native utterance
// sequence for the lifetime of this synthesizer and discard late callbacks.
// All methods are called on the WebView UI thread.
final class UtteranceScope {
  private long sequence;
  private String nativeId;
  private String pageId;

  String begin(String id) {
    pageId=id;
    nativeId=Long.toString(++sequence);
    return nativeId;
  }

  String resolve(String callback,boolean finished) {
    if(nativeId==null || !nativeId.equals(callback))return null;
    return finished?cancel():pageId;
  }

  String cancel() {
    String current=pageId;
    nativeId=null;
    pageId=null;
    return current;
  }
}
