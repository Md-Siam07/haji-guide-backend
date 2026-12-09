# ADR 0002: Ports for SMS and file storage

**Status:** accepted

`SmsProvider` and `StorageService` are abstract classes injected through Nest DI. Development uses `ConsoleSmsProvider` (prints the OTP in the API log) and `LocalStorageService` (disk). Production swaps in a Bangladeshi SMS gateway and a private S3-compatible bucket with signed URLs, by changing one provider line in the module. No business code changes.
