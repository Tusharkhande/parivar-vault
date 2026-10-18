package com.parivarvault

import com.facebook.react.bridge.*
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.io.IOException
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.security.NoSuchAlgorithmException
import java.security.SecureRandom
import javax.crypto.AEADBadTagException
import javax.crypto.Cipher
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.PBEKeySpec
import javax.crypto.spec.SecretKeySpec

class CryptoModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {

    override fun getName() = "CryptoModule"

    private val MAGIC = "PVV2".toByteArray(Charsets.US_ASCII)
    private val VERSION: Short = 2
    private val HEADER_LENGTH: Short = 34
    private val KDF_ID_SHA256: Byte = 1
    private val CIPHER_ID_GCM: Byte = 1
    private val KDF_ITERATIONS = 100000
    private val SALT_LENGTH = 16
    private val NONCE_LENGTH = 12

    private fun deriveKey(password: String, salt: ByteArray, kdfId: Byte, iterations: Int): SecretKeySpec {
        val algo = if (kdfId == KDF_ID_SHA256) "PBKDF2WithHmacSHA256" else throw IllegalArgumentException("Unsupported KDF: $kdfId")
        val factory = SecretKeyFactory.getInstance(algo)
        val spec = PBEKeySpec(password.toCharArray(), salt, iterations, 256)
        val secret = factory.generateSecret(spec)
        return SecretKeySpec(secret.encoded, "AES")
    }

    @ReactMethod
    fun encryptFile(inputPath: String, outputPath: String, password: String, promise: Promise) {
        Thread {
            val outputFile = File(outputPath)
            val parentDir = outputFile.parentFile ?: reactApplicationContext.cacheDir
            val tempOutputFile = File(parentDir, "${outputFile.name}.tmp_${System.currentTimeMillis()}")
            try {
                val inputFile = File(inputPath)
                if (!inputFile.exists()) throw IOException("Input file does not exist: $inputPath")

                val salt = ByteArray(SALT_LENGTH)
                val nonce = ByteArray(NONCE_LENGTH)
                val random = SecureRandom()
                random.nextBytes(salt)
                random.nextBytes(nonce)

                val secretKey = deriveKey(password, salt, KDF_ID_SHA256, KDF_ITERATIONS)

                val header = ByteBuffer.allocate(42).order(ByteOrder.BIG_ENDIAN)
                header.put(MAGIC)
                header.putShort(VERSION)
                header.putShort(HEADER_LENGTH)
                header.put(KDF_ID_SHA256)
                header.putInt(KDF_ITERATIONS)
                header.put(CIPHER_ID_GCM)
                header.put(salt)
                header.put(nonce)
                val headerBytes = header.array()

                val cipher = Cipher.getInstance("AES/GCM/NoPadding")
                cipher.init(Cipher.ENCRYPT_MODE, secretKey, GCMParameterSpec(128, nonce))
                cipher.updateAAD(headerBytes)

                FileInputStream(inputFile).use { fis ->
                    FileOutputStream(tempOutputFile).use { fos ->
                        fos.write(headerBytes)
                        val buffer = ByteArray(64 * 1024)
                        var bytesRead: Int
                        while (fis.read(buffer).also { bytesRead = it } != -1) {
                            val output = cipher.update(buffer, 0, bytesRead)
                            if (output != null) fos.write(output)
                        }
                        val finalOutput = cipher.doFinal()
                        if (finalOutput != null) fos.write(finalOutput)
                    }
                }

                if (outputFile.exists()) outputFile.delete()
                if (!tempOutputFile.renameTo(outputFile)) {
                    tempOutputFile.copyTo(outputFile, overwrite = true)
                    tempOutputFile.delete()
                }
                promise.resolve(true)
            } catch (e: NoSuchAlgorithmException) {
                if (tempOutputFile.exists()) tempOutputFile.delete()
                if (outputFile.exists()) outputFile.delete()
                promise.reject("UNSUPPORTED_ALGORITHM", e.message, e)
            } catch (e: IOException) {
                if (tempOutputFile.exists()) tempOutputFile.delete()
                if (outputFile.exists()) outputFile.delete()
                promise.reject("IO_ERROR", e.message, e)
            } catch (e: Exception) {
                if (tempOutputFile.exists()) tempOutputFile.delete()
                if (outputFile.exists()) outputFile.delete()
                promise.reject("CRYPTO_ERROR", e.message, e)
            }
        }.start()
    }

    @ReactMethod
    fun decryptFile(inputPath: String, outputPath: String, password: String, promise: Promise) {
        Thread {
            val outputFile = File(outputPath)
            val parentDir = outputFile.parentFile ?: reactApplicationContext.cacheDir
            val tempOutputFile = File(parentDir, "${outputFile.name}.tmp_${System.currentTimeMillis()}")
            try {
                val inputFile = File(inputPath)
                if (!inputFile.exists()) throw IOException("Input file does not exist: $inputPath")

                val headerBytes = ByteArray(42)
                FileInputStream(inputFile).use { fis ->
                    val read = fis.read(headerBytes)
                    if (read != 42) throw IllegalArgumentException("Invalid file: too short")
                    
                    val header = ByteBuffer.wrap(headerBytes).order(ByteOrder.BIG_ENDIAN)
                    val magic = ByteArray(4)
                    header.get(magic)
                    if (!magic.contentEquals(MAGIC)) throw IllegalArgumentException("Invalid magic bytes")
                    
                    val version = header.short
                    if (version != VERSION) throw IllegalArgumentException("Unsupported version: $version")
                    
                    val headerLen = header.short
                    if (headerLen != HEADER_LENGTH) throw IllegalArgumentException("Invalid header length")
                    
                    val kdfId = header.get()
                    if (kdfId != KDF_ID_SHA256) throw IllegalArgumentException("Unsupported KDF: $kdfId")

                    val iterations = header.int
                    if (iterations <= 0) throw IllegalArgumentException("Invalid iterations: $iterations")

                    val cipherId = header.get()
                    if (cipherId != CIPHER_ID_GCM) throw IllegalArgumentException("Unsupported cipher: $cipherId")
                    
                    val salt = ByteArray(SALT_LENGTH)
                    header.get(salt)
                    val nonce = ByteArray(NONCE_LENGTH)
                    header.get(nonce)

                    val secretKey = deriveKey(password, salt, kdfId, iterations)
                    val cipher = Cipher.getInstance("AES/GCM/NoPadding")
                    cipher.init(Cipher.DECRYPT_MODE, secretKey, GCMParameterSpec(128, nonce))
                    cipher.updateAAD(headerBytes)

                    FileOutputStream(tempOutputFile).use { fos ->
                        val buffer = ByteArray(64 * 1024)
                        var bytesRead: Int
                        while (fis.read(buffer).also { bytesRead = it } != -1) {
                            val output = cipher.update(buffer, 0, bytesRead)
                            if (output != null) fos.write(output)
                        }
                        val finalOutput = cipher.doFinal()
                        if (finalOutput != null) fos.write(finalOutput)
                    }
                }

                // Authentication succeeded! Atomic move/rename tempOutputFile to outputFile
                if (outputFile.exists()) outputFile.delete()
                if (!tempOutputFile.renameTo(outputFile)) {
                    tempOutputFile.copyTo(outputFile, overwrite = true)
                    tempOutputFile.delete()
                }
                promise.resolve(true)
            } catch (e: AEADBadTagException) {
                if (tempOutputFile.exists()) tempOutputFile.delete()
                if (outputFile.exists()) outputFile.delete()
                promise.reject("AUTH_FAILED", "Authentication failed: invalid password or corrupted file", e)
            } catch (e: IllegalArgumentException) {
                if (tempOutputFile.exists()) tempOutputFile.delete()
                if (outputFile.exists()) outputFile.delete()
                val msg = e.message ?: ""
                when {
                    msg.contains("Unsupported version") -> promise.reject("UNSUPPORTED_VERSION", msg, e)
                    msg.contains("Unsupported KDF") -> promise.reject("UNSUPPORTED_KDF", msg, e)
                    msg.contains("Unsupported cipher") -> promise.reject("UNSUPPORTED_CIPHER", msg, e)
                    else -> promise.reject("INVALID_HEADER", msg, e)
                }
            } catch (e: IOException) {
                if (tempOutputFile.exists()) tempOutputFile.delete()
                if (outputFile.exists()) outputFile.delete()
                promise.reject("IO_ERROR", e.message, e)
            } catch (e: Exception) {
                if (tempOutputFile.exists()) tempOutputFile.delete()
                if (outputFile.exists()) outputFile.delete()
                promise.reject("CRYPTO_ERROR", e.message, e)
            }
        }.start()
    }

    @ReactMethod
    fun verifyFile(inputPath: String, password: String, promise: Promise) {
        Thread {
            try {
                val inputFile = File(inputPath)
                if (!inputFile.exists()) throw IOException("Input file does not exist: $inputPath")

                val headerBytes = ByteArray(42)
                FileInputStream(inputFile).use { fis ->
                    val read = fis.read(headerBytes)
                    if (read != 42) throw IllegalArgumentException("Invalid file: too short")
                    
                    val header = ByteBuffer.wrap(headerBytes).order(ByteOrder.BIG_ENDIAN)
                    val magic = ByteArray(4)
                    header.get(magic)
                    if (!magic.contentEquals(MAGIC)) throw IllegalArgumentException("Invalid magic bytes")
                    
                    val version = header.short
                    if (version != VERSION) throw IllegalArgumentException("Unsupported version: $version")
                    
                    val headerLen = header.short
                    if (headerLen != HEADER_LENGTH) throw IllegalArgumentException("Invalid header length")
                    
                    val kdfId = header.get()
                    if (kdfId != KDF_ID_SHA256) throw IllegalArgumentException("Unsupported KDF: $kdfId")

                    val iterations = header.int
                    if (iterations <= 0) throw IllegalArgumentException("Invalid iterations: $iterations")

                    val cipherId = header.get()
                    if (cipherId != CIPHER_ID_GCM) throw IllegalArgumentException("Unsupported cipher: $cipherId")
                    
                    val salt = ByteArray(SALT_LENGTH)
                    header.get(salt)
                    val nonce = ByteArray(NONCE_LENGTH)
                    header.get(nonce)

                    val secretKey = deriveKey(password, salt, kdfId, iterations)
                    val cipher = Cipher.getInstance("AES/GCM/NoPadding")
                    cipher.init(Cipher.DECRYPT_MODE, secretKey, GCMParameterSpec(128, nonce))
                    cipher.updateAAD(headerBytes)

                    val buffer = ByteArray(64 * 1024)
                    var bytesRead: Int
                    while (fis.read(buffer).also { bytesRead = it } != -1) {
                        cipher.update(buffer, 0, bytesRead)
                        // Discard output
                    }
                    cipher.doFinal()
                }
                promise.resolve(true)
            } catch (e: AEADBadTagException) {
                promise.reject("AUTH_FAILED", "Authentication failed: invalid password or corrupted file", e)
            } catch (e: IllegalArgumentException) {
                val msg = e.message ?: ""
                when {
                    msg.contains("Unsupported version") -> promise.reject("UNSUPPORTED_VERSION", msg, e)
                    msg.contains("Unsupported KDF") -> promise.reject("UNSUPPORTED_KDF", msg, e)
                    msg.contains("Unsupported cipher") -> promise.reject("UNSUPPORTED_CIPHER", msg, e)
                    else -> promise.reject("INVALID_HEADER", msg, e)
                }
            } catch (e: IOException) {
                promise.reject("IO_ERROR", e.message, e)
            } catch (e: Exception) {
                promise.reject("CRYPTO_ERROR", e.message, e)
            }
        }.start()
    }

    @ReactMethod
    fun extractZipSafely(zipPath: String, destDirectory: String, txId: String, promise: Promise) {
        Thread {
            var validatedDestDir: File? = null
            try {
                val TX_ID_REGEX = Regex("^[a-zA-Z0-9_-]{5,64}$")
                if (txId.isBlank() || !TX_ID_REGEX.matches(txId)) {
                    throw SecurityException("Invalid transaction identifier: $txId")
                }

                val cacheDir = reactApplicationContext.cacheDir.canonicalFile
                val cacheCanonical = cacheDir.canonicalPath

                val expectedRestoreWorkspace = File(cacheDir, "pv_restore_$txId").canonicalFile
                val expectedVerifyWorkspace = File(cacheDir, "pv_verify_$txId").canonicalFile

                val expectedRestoreDest = File(expectedRestoreWorkspace, "extracted").canonicalFile
                val expectedVerifyDest = File(expectedVerifyWorkspace, "extracted").canonicalFile

                val suppliedDest = File(destDirectory).canonicalFile
                val suppliedDestCanonical = suppliedDest.canonicalPath

                val isRestoreDest = (suppliedDestCanonical == expectedRestoreDest.canonicalPath)
                val isVerifyDest = (suppliedDestCanonical == expectedVerifyDest.canonicalPath)

                if (!isRestoreDest && !isVerifyDest) {
                    throw SecurityException("Destination directory is not a validated transaction-owned extraction workspace: $destDirectory")
                }

                if (suppliedDestCanonical == cacheCanonical || suppliedDest.name != "extracted") {
                    throw SecurityException("Unsafe destination directory structure: $destDirectory")
                }

                val parentWorkspace = suppliedDest.parentFile?.canonicalFile
                if (parentWorkspace == null || 
                    (parentWorkspace.canonicalPath != expectedRestoreWorkspace.canonicalPath && 
                     parentWorkspace.canonicalPath != expectedVerifyWorkspace.canonicalPath)) {
                    throw SecurityException("Destination directory parent is not an authorized transaction workspace: $destDirectory")
                }

                // Strictly validated as transaction-owned directory
                validatedDestDir = suppliedDest

                val zipFile = File(zipPath)
                if (!zipFile.exists()) throw IOException("ZIP file does not exist: $zipPath")

                if (!suppliedDest.exists()) {
                    suppliedDest.mkdirs()
                }

                val MAX_ENTRIES = 5000
                val MAX_TOTAL_BYTES = 500L * 1024L * 1024L // 500 MB uncompressed limit
                var entryCount = 0
                var totalBytesExtracted = 0L
                val seenEntries = HashSet<String>()

                java.util.zip.ZipFile(zipFile).use { zip ->
                    val entries = zip.entries()
                    while (entries.hasMoreElements()) {
                        val entry = entries.nextElement()
                        entryCount++
                        if (entryCount > MAX_ENTRIES) {
                            throw SecurityException("ZIP archive exceeds maximum entry count of $MAX_ENTRIES")
                        }

                        // Normalize entry path and check for traversal
                        val rawName = entry.name
                        val normalizedName = rawName.replace('\\', '/')

                        if (normalizedName.isBlank() ||
                            normalizedName.contains("..") ||
                            normalizedName.startsWith("/") ||
                            rawName.startsWith("\\")
                        ) {
                            throw SecurityException("ZIP entry contains unsafe traversal path: $rawName")
                        }

                        if (!seenEntries.add(normalizedName)) {
                            throw SecurityException("ZIP archive contains duplicate entry: $normalizedName")
                        }

                        val targetFile = File(suppliedDest, normalizedName).canonicalFile
                        val targetCanonical = targetFile.canonicalPath

                        // Enforce that targetFile is strictly inside destDir
                        if (!targetCanonical.startsWith(suppliedDestCanonical + File.separator) && targetCanonical != suppliedDestCanonical) {
                            throw SecurityException("ZIP entry resolves outside destination directory: $rawName")
                        }

                        if (entry.isDirectory) {
                            targetFile.mkdirs()
                        } else {
                            targetFile.parentFile?.mkdirs()
                            val buffer = ByteArray(32 * 1024)
                            zip.getInputStream(entry).use { input ->
                                FileOutputStream(targetFile).use { output ->
                                    var bytesRead: Int
                                    while (input.read(buffer).also { bytesRead = it } != -1) {
                                        totalBytesExtracted += bytesRead
                                        if (totalBytesExtracted > MAX_TOTAL_BYTES) {
                                            throw SecurityException("ZIP archive exceeds total uncompressed size limit of 500MB")
                                        }
                                        output.write(buffer, 0, bytesRead)
                                    }
                                }
                            }
                        }
                    }
                }
                promise.resolve(suppliedDestCanonical)
            } catch (e: SecurityException) {
                cleanupDestDir(validatedDestDir)
                promise.reject("INVALID_ZIP", e.message, e)
            } catch (e: Exception) {
                cleanupDestDir(validatedDestDir)
                promise.reject("INVALID_ZIP", "Failed to extract ZIP: " + e.message, e)
            }
        }.start()
    }

    private fun cleanupDestDir(destDir: File?) {
        // Only clean up if the directory was strictly validated as transaction-owned
        if (destDir == null) return
        try {
            val cacheCanonical = reactApplicationContext.cacheDir.canonicalFile.canonicalPath
            val destCanonical = destDir.canonicalPath
            if (!destCanonical.startsWith(cacheCanonical + File.separator) || destCanonical == cacheCanonical) {
                return
            }
            val parent = destDir.parentFile?.canonicalFile
            val parentName = parent?.name ?: ""
            if (destDir.name != "extracted" || (!parentName.startsWith("pv_restore_") && !parentName.startsWith("pv_verify_"))) {
                return
            }
            if (destDir.exists()) {
                destDir.deleteRecursively()
            }
        } catch (ignored: Exception) {}
    }
}

