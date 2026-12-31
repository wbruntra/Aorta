cask "aorta" do
  version "0.1.7"
  sha256 "50c1777385a3110d2fdd49e69bfb2e82761ff33e6c2daa2b1b7d92b6aba69036"

  url "https://github.com/aarushvan/Aorta/releases/download/v#{version}/Aorta-#{version}-macos-arm64-unsigned.dmg"
  name "Aorta"
  desc "Native code editor written in Blood with VS Code shortcuts, themes, and settings"
  homepage "https://github.com/aarushvan/Aorta"

  depends_on macos: :sequoia
  depends_on arch: :arm64

  app "Aorta.app"
  binary "#{appdir}/Aorta.app/Contents/MacOS/aorta"

  zap trash: [
    "~/Library/Application Support/Aorta",
    "~/Library/Caches/com.aorta.editor",
    "~/Library/Preferences/com.aorta.editor.plist",
  ]
end
