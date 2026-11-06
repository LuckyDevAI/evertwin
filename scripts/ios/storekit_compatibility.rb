# The plugin's SDK scan can see StoreKit declarations from a different Xcode
# than the one compiling the app. Keep standard StoreKit purchases enabled,
# but remove its opt-in experimental code from this CocoaPods target only.
module StoreKitCompatibility
  SETTINGS = %w[OTHER_SWIFT_FLAGS SWIFT_ACTIVE_COMPILATION_CONDITIONS].freeze
  DEFINE = 'STOREKIT_26_5'.freeze

  def self.clean(value, setting)
    if value.is_a?(Array)
      result = []
      index = 0
      while index < value.length
        item = value[index]
        if setting == 'OTHER_SWIFT_FLAGS' && item == '-D' && value[index + 1] == DEFINE
          index += 2
          next
        end
        cleaned = clean(item, setting)
        result << cleaned unless cleaned.is_a?(String) && cleaned.strip.empty?
        index += 1
      end
      return result
    end
    return value unless value.is_a?(String)

    expression = if setting == 'OTHER_SWIFT_FLAGS'
                   /(?<!\S)-D\s*#{DEFINE}(?!\S)/
                 else
                   /(?<!\S)#{DEFINE}(?!\S)/
                 end
    value.gsub(expression, '').strip
  end

  def self.apply(installer)
    installer.pods_project.targets.each do |target|
      next unless target.name == 'CapgoNativePurchases'

      target.build_configurations.each do |configuration|
        # Overrides alone cannot remove the define inherited from the podspec's
        # generated xcconfig, and dropping $(inherited) would lose other flags.
        SETTINGS.each do |setting|
          next unless configuration.build_settings.key?(setting)

          configuration.build_settings[setting] = clean(configuration.build_settings[setting], setting)
        end

        reference = configuration.base_configuration_reference
        next unless reference

        path = reference.real_path
        original = File.read(path)
        updated = original.gsub(/^((?:OTHER_SWIFT_FLAGS|SWIFT_ACTIVE_COMPILATION_CONDITIONS)(?:\[[^\]\r\n]+\])*[ \t]*=[ \t]*)([^\r\n]*)/) do
          prefix = Regexp.last_match(1)
          value = Regexp.last_match(2)
          setting = prefix.start_with?('OTHER_SWIFT_FLAGS') ? 'OTHER_SWIFT_FLAGS' : 'SWIFT_ACTIVE_COMPILATION_CONDITIONS'
          prefix + clean(value, setting)
        end
        File.write(path, updated) unless updated == original
      end
    end
  end
end