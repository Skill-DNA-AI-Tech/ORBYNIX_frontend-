from pathlib import Path


def main() -> None:
    gradle_path = Path("app/build.gradle")
    txt = gradle_path.read_text(encoding="utf-8")

    release_cfg = (
        "        release {\n"
        "            if (project.hasProperty('ORBYNIX_UPLOAD_STORE_FILE')) {\n"
        "                storeFile file(ORBYNIX_UPLOAD_STORE_FILE)\n"
        "                storePassword ORBYNIX_UPLOAD_STORE_PASSWORD\n"
        "                keyAlias ORBYNIX_UPLOAD_KEY_ALIAS\n"
        "                keyPassword ORBYNIX_UPLOAD_KEY_PASSWORD\n"
        "            }\n"
        "        }\n"
    )

    if "signingConfigs {" in txt and "ORBYNIX_UPLOAD_STORE_FILE" not in txt:
        txt = txt.replace("signingConfigs {\n", "signingConfigs {\n" + release_cfg, 1)

    bt_parts = txt.split("buildTypes {", 1)
    if len(bt_parts) == 2:
        rel_parts = bt_parts[1].split("release {", 1)
        if len(rel_parts) == 2:
            rel_parts[1] = rel_parts[1].replace(
                "signingConfig signingConfigs.debug",
                "signingConfig signingConfigs.release",
                1,
            )
            bt_parts[1] = "release {".join(rel_parts)
        txt = "buildTypes {".join(bt_parts)

    gradle_path.write_text(txt, encoding="utf-8")
    print("Patched app/build.gradle with release signingConfig.")


if __name__ == "__main__":
    main()
