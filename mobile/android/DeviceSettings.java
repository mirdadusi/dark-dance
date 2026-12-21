package tech.inspaired.darkdance;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.Drawable;
import android.view.Gravity;
import android.view.View;
import android.widget.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Only graphics, volume and haptics live here. Player data stays with the game. */
final class DeviceSettings {
    private static final String[] LABELS = {"Low", "Balanced", "High", "Ultra"};
    private static final double[] STEPS = {0.75, 1, 1.25, 2};
    private static final Pattern PREFS = Pattern.compile("prefs:([0-9.]+):([0-9.]+)");
    private int quality = 1;
    private double volume = 0.45;
    boolean haptics = true;

    void load(SharedPreferences prefs) {
        int step = prefs.getInt("graphics", 1);
        int percent = prefs.getInt("volume", 45);
        if (step >= 0 && step < STEPS.length) quality = step;
        if (percent >= 0 && percent <= 100) volume = percent / 100.0;
        haptics = prefs.getBoolean("haptics", true);
    }

    void save(SharedPreferences prefs) {
        prefs.edit().putInt("graphics", quality).putInt("volume", percent())
                .putBoolean("haptics", haptics).apply();
    }

    // Only the native dialog can change haptics.
    boolean update(String command) {
        Matcher match = PREFS.matcher(command);
        if (!match.matches()) return false;
        try {
            double q = Double.parseDouble(match.group(1)), v = Double.parseDouble(match.group(2));
            if (!(v >= 0 && v <= 1)) return false;
            for (int i = 0; i < STEPS.length; i++) {
                if (q != STEPS[i]) continue;
                if (quality == i && volume == v) return false;
                quality = i;
                volume = v;
                return true;
            }
        } catch (NumberFormatException ignored) {}
        return false;
    }

    private int percent() { return (int) Math.round(100 * volume); }

    String asJson() {
        return "{\"quality\":" + STEPS[quality] + ",\"volume\":" + volume + ",\"haptics\":" + haptics + "}";
    }

    AlertDialog dialog(Activity activity, Runnable apply) {
        ScrollView scroll = new ScrollView(activity);
        LinearLayout form = new LinearLayout(activity);
        form.setOrientation(LinearLayout.VERTICAL);
        int space = Math.round(activity.getResources().getDisplayMetrics().density * 8);
        form.setPadding(3 * space, 2 * space, 3 * space, 2 * space);
        scroll.addView(form);

        TextView title = label(activity, "Device settings");
        title.setTextSize(21);
        title.setTextColor(Color.rgb(228, 195, 132));
        title.setTypeface(Typeface.SERIF);
        title.setGravity(Gravity.CENTER_VERTICAL);
        title.setPadding(3 * space, 2 * space, 3 * space, 0);
        Drawable crest = activity.getDrawable(R.drawable.crest);
        crest.setBounds(0, 0, 5 * space, 5 * space);
        title.setCompoundDrawablesRelative(crest, null, null, null);
        title.setCompoundDrawablePadding(2 * space);

        LinearLayout row = new LinearLayout(activity);
        row.setGravity(Gravity.CENTER_VERTICAL);
        TextView graphics = label(activity, "Graphics");
        row.addView(graphics, new LinearLayout.LayoutParams(0, -2, 1));
        Spinner preset = new Spinner(activity);
        preset.setId(View.generateViewId());
        graphics.setLabelFor(preset.getId());
        ArrayAdapter<String> options = new ArrayAdapter<>(activity, android.R.layout.simple_spinner_item, LABELS);
        options.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        preset.setAdapter(options);
        preset.setSelection(quality);
        preset.setMinimumHeight(6 * space);
        row.addView(preset);
        form.addView(row);

        TextView sound = label(activity, "Game volume   " + percent() + "%");
        sound.setPadding(0, 2 * space, 0, 0);
        form.addView(sound);
        SeekBar slider = new SeekBar(activity);
        slider.setContentDescription("Game volume");
        slider.setMax(100);
        slider.setProgress(percent());
        slider.setMinimumHeight(6 * space);
        slider.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
            @Override public void onProgressChanged(SeekBar bar, int value, boolean user) {
                sound.setText("Game volume   " + value + "%");
            }
            @Override public void onStartTrackingTouch(SeekBar bar) {}
            @Override public void onStopTrackingTouch(SeekBar bar) {}
        });
        form.addView(slider);

        Switch hapticSwitch = new Switch(activity);
        hapticSwitch.setTypeface(Typeface.SANS_SERIF);
        hapticSwitch.setText("Combat haptics");
        hapticSwitch.setTextSize(17);
        hapticSwitch.setMinimumHeight(6 * space);
        hapticSwitch.setChecked(haptics);
        form.addView(hapticSwitch);
        TextView hint = label(activity, "Choose Low for longer battery life. Combat haptics respond to spells, hits and level ups on supported devices.");
        hint.setTextSize(14);
        hint.setTextColor(Color.rgb(187, 206, 214));
        hint.setPadding(0, space, 0, 0);
        form.addView(hint);
        return new AlertDialog.Builder(activity, R.style.DeviceDialog)
                .setCustomTitle(title).setView(scroll)
                .setNegativeButton("Cancel", null)
                .setPositiveButton("Apply", (dialog, button) -> {
                    quality = preset.getSelectedItemPosition();
                    volume = slider.getProgress() / 100.0;
                    haptics = hapticSwitch.isChecked();
                    apply.run();
                }).create();
    }

    private static TextView label(Activity activity, String title) {
        TextView label = new TextView(activity);
        label.setText(title);
        label.setTextColor(Color.WHITE);
        label.setTypeface(Typeface.SANS_SERIF);
        label.setTextSize(17);
        return label;
    }
}
