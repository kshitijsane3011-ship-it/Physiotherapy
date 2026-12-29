package com.physioapp.patient;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.JSObject;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.security.KeyStore;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

@CapacitorPlugin(name = "SecureSession")
public class SecureSessionPlugin extends Plugin {

    private static final String KEY_ALIAS =
        "PhysioAppPatientSessionKey";

    private static final String PREF_NAME =
        "PhysioAppSecureSession";

    private static final String TOKEN_KEY =
        "encrypted_refresh_token";

    private static final String IV_KEY =
        "refresh_token_iv";

    private synchronized SecretKey getSecretKey()
        throws Exception {

        KeyStore keyStore =
            KeyStore.getInstance("AndroidKeyStore");

        keyStore.load(null);

        if (keyStore.containsAlias(KEY_ALIAS)) {
            return (SecretKey)
                keyStore.getKey(KEY_ALIAS, null);
        }

        KeyGenerator generator =
            KeyGenerator.getInstance(
                KeyProperties.KEY_ALGORITHM_AES,
                "AndroidKeyStore"
            );

        generator.init(
            new KeyGenParameterSpec.Builder(
                KEY_ALIAS,
                KeyProperties.PURPOSE_ENCRYPT |
                KeyProperties.PURPOSE_DECRYPT
            )
            .setBlockModes(
                KeyProperties.BLOCK_MODE_GCM
            )
            .setEncryptionPaddings(
                KeyProperties.ENCRYPTION_PADDING_NONE
            )
            .setKeySize(256)
            .setRandomizedEncryptionRequired(true)
            .build()
        );

        return generator.generateKey();
    }

    private SharedPreferences preferences() {

        return getContext().getSharedPreferences(
            PREF_NAME,
            Context.MODE_PRIVATE
        );
    }

    @PluginMethod
    public synchronized void saveToken(PluginCall call) {

        String token = call.getString("token");

        if (
            token == null ||
            !token.matches("[a-f0-9]{96}")
        ) {
            call.reject("Invalid refresh token.");
            return;
        }

        try {

            Cipher cipher =
                Cipher.getInstance("AES/GCM/NoPadding");

            cipher.init(
                Cipher.ENCRYPT_MODE,
                getSecretKey()
            );

            byte[] encrypted = cipher.doFinal(
                token.getBytes("UTF-8")
            );

            String encryptedToken =
                Base64.encodeToString(
                    encrypted,
                    Base64.NO_WRAP
                );

            String iv =
                Base64.encodeToString(
                    cipher.getIV(),
                    Base64.NO_WRAP
                );

            boolean saved = preferences()
                .edit()
                .putString(TOKEN_KEY, encryptedToken)
                .putString(IV_KEY, iv)
                .commit();

            if (!saved) {
                call.reject("Unable to save session.");
                return;
            }

            call.resolve();

        } catch (Exception e) {

            call.reject("Secure session storage failed.");

        }
    }

    @PluginMethod
    public synchronized void getToken(PluginCall call) {

        try {

            String encrypted =
                preferences().getString(
                    TOKEN_KEY, null
                );

            String iv =
                preferences().getString(
                    IV_KEY, null
                );

            JSObject result = new JSObject();

            if (encrypted == null || iv == null) {

                result.put("token", "");
                call.resolve(result);
                return;

            }

            Cipher cipher =
                Cipher.getInstance("AES/GCM/NoPadding");

            GCMParameterSpec spec =
                new GCMParameterSpec(
                    128,
                    Base64.decode(iv, Base64.NO_WRAP)
                );

            cipher.init(
                Cipher.DECRYPT_MODE,
                getSecretKey(),
                spec
            );

            byte[] decrypted = cipher.doFinal(
                Base64.decode(
                    encrypted,
                    Base64.NO_WRAP
                )
            );

            result.put(
                "token",
                new String(decrypted, "UTF-8")
            );

            call.resolve(result);

        } catch (Exception e) {

            call.reject("Unable to restore secure session.");

        }
    }

    @PluginMethod
    public synchronized void clearToken(PluginCall call) {

        boolean cleared = preferences()
            .edit()
            .remove(TOKEN_KEY)
            .remove(IV_KEY)
            .commit();

        if (cleared) {
            call.resolve();
        } else {
            call.reject("Unable to clear session.");
        }
    }

    private String draftKey(PluginCall call) {

        String key = call.getString("key");

        if (key == null ||
            !key.matches("[a-zA-Z0-9_-]{1,160}")) {

            throw new IllegalArgumentException(
                "Invalid exercise session key."
            );
        }

        return "exercise_draft_" + key;
    }

    @PluginMethod
    public synchronized void saveDraft(PluginCall call) {

        try {

            String key = draftKey(call);
            String data = call.getString("data");

            if (data == null || data.length() > 8192) {
                call.reject("Invalid exercise progress.");
                return;
            }

            Cipher cipher =
                Cipher.getInstance("AES/GCM/NoPadding");

            cipher.init(
                Cipher.ENCRYPT_MODE,
                getSecretKey()
            );

            cipher.updateAAD(key.getBytes("UTF-8"));

            byte[] encrypted = cipher.doFinal(
                data.getBytes("UTF-8")
            );

            String stored =
                Base64.encodeToString(
                    cipher.getIV(), Base64.NO_WRAP
                ) + ":" +
                Base64.encodeToString(
                    encrypted, Base64.NO_WRAP
                );

            boolean saved = preferences()
                .edit()
                .putString(key, stored)
                .commit();

            if (!saved) {
                call.reject("Unable to save progress.");
                return;
            }

            call.resolve();

        } catch (Exception e) {

            call.reject("Exercise progress storage failed.");

        }
    }

    @PluginMethod
    public synchronized void getDraft(PluginCall call) {

        try {

            String key = draftKey(call);

            String stored =
                preferences().getString(key, null);

            JSObject result = new JSObject();

            if (stored == null) {

                result.put("data", "");
                call.resolve(result);
                return;

            }

            String[] parts = stored.split(":", 2);

            Cipher cipher =
                Cipher.getInstance("AES/GCM/NoPadding");

            cipher.init(
                Cipher.DECRYPT_MODE,
                getSecretKey(),
                new GCMParameterSpec(
                    128,
                    Base64.decode(
                        parts[0], Base64.NO_WRAP
                    )
                )
            );

            cipher.updateAAD(key.getBytes("UTF-8"));

            byte[] decrypted = cipher.doFinal(
                Base64.decode(
                    parts[1], Base64.NO_WRAP
                )
            );

            result.put(
                "data",
                new String(decrypted, "UTF-8")
            );

            call.resolve(result);

        } catch (Exception e) {

            call.reject("Unable to restore exercise progress.");

        }
    }

    @PluginMethod
    public synchronized void clearDraft(PluginCall call) {

        try {

            String key = draftKey(call);

            boolean cleared = preferences()
                .edit()
                .remove(key)
                .commit();

            if (!cleared) {
                call.reject("Unable to clear progress.");
                return;
            }

            call.resolve();

        } catch (Exception e) {

            call.reject("Unable to clear exercise progress.");

        }
    }
}
