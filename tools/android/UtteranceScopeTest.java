package org.moymir.pilot;

// JDK-only regression test. No device, speech engine, or microphone is opened.
public final class UtteranceScopeTest {
  public static void main(String[] args) {
    UtteranceScope speech=new UtteranceScope();
    String before=speech.begin("1");
    check("1".equals(speech.resolve(before,false)));
    check("1".equals(speech.cancel()));
    check(speech.resolve(before,false)==null);
    String after=speech.begin("1");
    check(!before.equals(after));
    check(speech.resolve(before,true)==null);
    check("1".equals(speech.resolve(after,false)));
    check("1".equals(speech.resolve(after,true)));
    check(speech.resolve(after,false)==null);
    check(speech.resolve(after,true)==null);
    String old=speech.begin("2");
    String latest=speech.begin("3");
    check(speech.resolve(old,false)==null);
    check(speech.resolve(old,true)==null);
    check("3".equals(speech.resolve(latest,true)));
    check(speech.cancel()==null);
  }
  private static void check(boolean value) {
    if(!value)throw new AssertionError("Unexpected speech callback");
  }
}
