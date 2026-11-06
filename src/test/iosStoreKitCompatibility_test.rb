require 'minitest/autorun'
require 'fileutils'
require 'tmpdir'
require 'pathname'
require 'shellwords'

# Load the real Podfile hook with a minimal CocoaPods fixture, without Xcode.
class StoreKitCompatibilityTests < Minitest::Test
  ROOT = File.expand_path('../..', __dir__)
  Configuration = Struct.new(:name, :build_settings, :base_configuration_reference)
  Reference = Struct.new(:real_path)
  Target = Struct.new(:name, :build_configurations)
  Project = Struct.new(:targets)
  Installer = Struct.new(:pods_project)

  def setup
    @directory = Dir.mktmpdir('storekit-compatibility-')
    podfile = File.join(@directory, 'ios/App/Podfile')
    helpers = File.join(@directory, 'node_modules/@capacitor/ios/scripts/pods_helpers.rb')
    FileUtils.mkdir_p(File.dirname(podfile))
    FileUtils.mkdir_p(File.dirname(helpers))
    File.write(helpers, 'def assertDeploymentTarget(installer); end')
    FileUtils.cp(File.join(ROOT, 'ios/App/Podfile'), podfile)
    scripts = File.join(@directory, 'scripts/ios')
    FileUtils.mkdir_p(scripts)
    Dir[File.join(ROOT, 'scripts/ios/*.rb')].each { |path| FileUtils.cp(path, scripts) }

    @dsl = Object.new
    def @dsl.platform(*); end
    def @dsl.use_frameworks!; end
    def @dsl.install!(*); end
    def @dsl.pod(*); end
    def @dsl.target(*)
      yield
    end
    def @dsl.post_install(&block)
      @install_hook = block
    end
    def @dsl.post_integrate(&block); end
    def @dsl.apply(installer)
      @install_hook.call(installer)
    end
    @dsl.instance_eval(File.read(podfile), podfile)
  end

  def teardown
    FileUtils.remove_entry(@directory)
    Object.send(:remove_const, :StoreKitCompatibility) if Object.const_defined?(:StoreKitCompatibility)
  end

  def config(name, flags = nil, conditions = nil)
    path = Pathname.new(File.join(@directory, "#{name}.xcconfig"))
    path.write("OTHER_SWIFT_FLAGS = $(inherited) -D COCOAPODS -D STOREKIT_26_5 -D DEBUG\nSWIFT_ACTIVE_COMPILATION_CONDITIONS = $(inherited) STOREKIT_26_5 DEBUG\nOTHER_LDFLAGS = $(inherited) -framework \"StoreKit\"\n")
    settings = {}
    settings['OTHER_SWIFT_FLAGS'] = flags unless flags.nil?
    settings['SWIFT_ACTIVE_COMPILATION_CONDITIONS'] = conditions unless conditions.nil?
    Configuration.new(name, settings, Reference.new(path))
  end

  def apply(configurations, other_targets = [])
    @dsl.apply(Installer.new(Project.new([Target.new('CapgoNativePurchases', configurations), *other_targets])))
  end

  def tokens(value)
    value.is_a?(Array) ? value.flat_map { |item| Shellwords.split(item) } : Shellwords.split(value)
  end

  def test_removes_detected_define_from_debug_and_release_xcconfigs
    configurations = [config('Debug'), config('Release')]
    apply(configurations)
    configurations.each do |configuration|
      flags = configuration.base_configuration_reference.real_path.read.lines.find { |line| line.start_with?('OTHER_SWIFT_FLAGS =') }.split('=', 2).last
      assert_equal ['$(inherited)', '-D', 'COCOAPODS', '-D', 'DEBUG'], tokens(flags)
    end
  end

  def test_removes_paired_and_joined_defines_from_string_override
    configuration = config('Release', '$(inherited) -D STOREKIT_26_5 -DSTOREKIT_26_5 -D DEBUG -Xfrontend -warn-long-function-bodies=100')
    apply([configuration])
    assert_equal ['$(inherited)', '-D', 'DEBUG', '-Xfrontend', '-warn-long-function-bodies=100'], tokens(configuration.build_settings['OTHER_SWIFT_FLAGS'])
  end

  def test_removes_array_defines_without_stranding_a_dash_d
    configuration = config('Release', ['$(inherited)', '-D', 'STOREKIT_26_5', '-DSTOREKIT_26_5', '-D STOREKIT_26_5', '-D', 'DEBUG'])
    apply([configuration])
    assert_kind_of Array, configuration.build_settings['OTHER_SWIFT_FLAGS']
    assert_equal ['$(inherited)', '-D', 'DEBUG'], tokens(configuration.build_settings['OTHER_SWIFT_FLAGS'])
  end

  def test_preserves_similar_names_and_quoted_unrelated_arguments
    configuration = config('Release', '$(inherited) -DSTOREKIT_26_50 -D STOREKIT_26_5_EXTRA -Xcc "-I/path with spaces"')
    original = configuration.build_settings['OTHER_SWIFT_FLAGS']
    apply([configuration])
    assert_equal original, configuration.build_settings['OTHER_SWIFT_FLAGS']
  end

  def test_removes_only_the_experimental_active_condition
    configuration = config('Release', nil, ['$(inherited)', 'STOREKIT_26_5', 'DEBUG'])
    apply([configuration])
    assert_equal ['$(inherited)', 'DEBUG'], configuration.build_settings['SWIFT_ACTIVE_COMPILATION_CONDITIONS']
    assert_includes configuration.base_configuration_reference.real_path.read, 'SWIFT_ACTIVE_COMPILATION_CONDITIONS = $(inherited)  DEBUG'
  end

  def test_does_not_change_other_pods_or_linker_settings
    purchase = config('Purchase', '$(inherited) -DSTOREKIT_26_5')
    onesignal = config('OneSignal', '$(inherited) -DSTOREKIT_26_5')
    original = onesignal.base_configuration_reference.real_path.read
    apply([purchase], [Target.new('OneSignalXCFramework', [onesignal])])
    assert_equal original, onesignal.base_configuration_reference.real_path.read
    assert_equal '$(inherited) -DSTOREKIT_26_5', onesignal.build_settings['OTHER_SWIFT_FLAGS']
    assert_includes purchase.base_configuration_reference.real_path.read, 'OTHER_LDFLAGS = $(inherited) -framework "StoreKit"'
  end

  def test_repeated_sync_is_idempotent_and_does_not_add_overrides
    configuration = config('Release')
    apply([configuration])
    first = configuration.base_configuration_reference.real_path.read
    apply([configuration])
    assert_equal first, configuration.base_configuration_reference.real_path.read
    assert_empty configuration.build_settings
  end

  def test_supports_a_target_without_a_base_configuration
    configuration = Configuration.new('Release', { 'OTHER_SWIFT_FLAGS' => '-DSTOREKIT_26_5 -DDEBUG' }, nil)
    apply([configuration])
    assert_equal '-DDEBUG', configuration.build_settings['OTHER_SWIFT_FLAGS']
  end
end