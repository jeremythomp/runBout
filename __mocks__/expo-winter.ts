// Mock Expo winter runtime to prevent lazy getter issues in Jest environment
// The real module installs polyfills (URL, TextDecoder, __ExpoImportMetaRegistry etc.)
// that cause "import outside test scope" errors when their lazy getters fire.

export {};
