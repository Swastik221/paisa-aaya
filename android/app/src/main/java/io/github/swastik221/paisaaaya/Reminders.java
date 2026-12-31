package io.github.swastik221.paisaaaya;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Tells the supplier when a buyer's next step is due, at about ten in the morning. All of it stays on the phone. */
public final class Reminders extends BroadcastReceiver {
    static final String BUYER = "buyer";
    private static final String CHANNEL = "payments", LIST = "list", ASKED = "asked";
    private static final LocalTime WHEN = LocalTime.of(10, 0);

    private static SharedPreferences saved(Context context) {
        return context.getSharedPreferences("reminders", Context.MODE_PRIVATE);
    }

    /** True once only, so the permission question is never repeated. */
    static boolean firstAsk(Context context) {
        if (saved(context).getBoolean(ASKED, false)) return false;
        saved(context).edit().putBoolean(ASKED, true).apply();
        return true;
    }

    /** Replaces the list. The page has just shown anything due today, so only later days are kept. */
    static boolean save(Context context, String json) {
        JSONArray later = new JSONArray();
        try {
            JSONArray all = new JSONArray(json);
            for (int i = 0; i < all.length(); i++) if (day(all.getJSONObject(i)).isAfter(LocalDate.now())) later.put(all.getJSONObject(i));
        } catch (JSONException | DateTimeParseException e) {
            return false;
        }
        keep(context, later);
        return later.length() > 0;
    }

    private static LocalDate day(JSONObject item) throws JSONException {
        return LocalDate.parse(item.getString("on"));
    }

    private static void keep(Context context, JSONArray list) {
        saved(context).edit().putString(LIST, list.toString()).apply();
        AlarmManager alarms = context.getSystemService(AlarmManager.class);
        PendingIntent ring = PendingIntent.getBroadcast(context, 0, new Intent(context, Reminders.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        LocalDate next = null;
        for (int i = 0; i < list.length(); i++) {
            LocalDate on = day(list.optJSONObject(i), LocalDate.MAX);
            if (next == null || on.isBefore(next)) next = on;
        }
        if (next == null) alarms.cancel(ring);
        else alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next.atTime(WHEN).atZone(ZoneId.systemDefault()).toInstant().toEpochMilli(), ring);
    }

    private static LocalDate day(JSONObject item, LocalDate otherwise) {
        try { return day(item); } catch (JSONException | DateTimeParseException e) { return otherwise; }
    }

    /** Runs when the alarm rings, and after a restart, which clears alarms. */
    @Override
    public void onReceive(Context context, Intent intent) {
        JSONArray later = new JSONArray();
        try {
            JSONArray all = new JSONArray(saved(context).getString(LIST, "[]"));
            for (int i = 0; i < all.length(); i++) {
                JSONObject item = all.getJSONObject(i);
                if (day(item).atTime(WHEN).isAfter(LocalDate.now().atTime(LocalTime.now()))) later.put(item);
                else show(context, item);
            }
        } catch (JSONException | DateTimeParseException e) {
            return;
        }
        keep(context, later);
    }

    private static void show(Context context, JSONObject item) throws JSONException {
        String id = item.getString("id");
        NotificationManager notes = context.getSystemService(NotificationManager.class);
        notes.createNotificationChannel(new NotificationChannel(CHANNEL, context.getString(R.string.channel), NotificationManager.IMPORTANCE_DEFAULT));
        Intent open = new Intent(context, MainActivity.class).putExtra(BUYER, id);
        notes.notify(id, 0, new Notification.Builder(context, CHANNEL)
                .setSmallIcon(R.drawable.bell).setColor(context.getColor(R.color.ink))
                .setContentTitle(item.getString("title")).setContentText(item.getString("text"))
                .setStyle(new Notification.BigTextStyle().bigText(item.getString("text")))
                .setVisibility(Notification.VISIBILITY_PRIVATE).setAutoCancel(true)
                .setContentIntent(PendingIntent.getActivity(context, id.hashCode(), open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE))
                .build());
    }
}
