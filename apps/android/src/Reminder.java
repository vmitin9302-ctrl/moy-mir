package org.moymir.pilot;

import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.os.Build;
import java.util.Calendar;

public final class Reminder extends BroadcastReceiver {
  static final String CHANNEL="practice";
  static boolean enabled(Context c) {
    return Build.VERSION.SDK_INT<33 || c.checkSelfPermission("android.permission.POST_NOTIFICATIONS")==PackageManager.PERMISSION_GRANTED;
  }
  static void schedule(Context context,int minutes) {
    AlarmManager manager=context.getSystemService(AlarmManager.class);
    PendingIntent callback=PendingIntent.getBroadcast(context,1,new Intent(context,Reminder.class),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
    manager.cancel(callback);
    context.getSharedPreferences(CHANNEL,0).edit().putInt("minutes",minutes).apply();
    if(minutes<0||!enabled(context))return;
    Calendar time=Calendar.getInstance();
    time.set(Calendar.HOUR_OF_DAY,minutes/60);
    time.set(Calendar.MINUTE,minutes%60);
    time.set(Calendar.SECOND,0);
    if(time.getTimeInMillis()<=System.currentTimeMillis())time.add(Calendar.DAY_OF_YEAR,1);
    manager.setInexactRepeating(AlarmManager.RTC,time.getTimeInMillis(),AlarmManager.INTERVAL_DAY,callback);
  }
  @Override public void onReceive(Context context,Intent intent) {
    if(!enabled(context)||context.getSharedPreferences(CHANNEL,0).getInt("minutes",-1)<0)return;
    NotificationManager manager=context.getSystemService(NotificationManager.class);
    NotificationChannel channel=new NotificationChannel(CHANNEL,"Занятия",NotificationManager.IMPORTANCE_LOW);
    channel.setSound(null,null);
    channel.enableVibration(false);
    manager.createNotificationChannel(channel);
    PendingIntent launch=PendingIntent.getActivity(context,2,new Intent(context,LessonActivity.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP),PendingIntent.FLAG_IMMUTABLE);
    manager.notify(1,new Notification.Builder(context,CHANNEL).setSmallIcon(R.drawable.launcher)
      .setContentTitle("Мой мир").setContentText("Можно выбрать занятие на острове").setContentIntent(launch).setAutoCancel(true).build());
  }
}
