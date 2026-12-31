plugins { id("com.android.application") }

android {
    namespace = "io.github.swastik221.paisaaaya"
    compileSdk = 36
    defaultConfig {
        applicationId = "io.github.swastik221.paisaaaya"
        minSdk = 26
        targetSdk = 36
        versionCode = 1
        versionName = "1.0"
    }
    buildFeatures { buildConfig = true }
    buildTypes {
        debug {
            // The test build installs beside the store version and never replaces it.
            applicationIdSuffix = ".test"
            versionNameSuffix = "-test"
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}
