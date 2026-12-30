# Sure v2026.12.9 ignores APP_PROTOCOL, so links in its emails (including
# password reset tokens) would always be http://.
protocol = ENV["APP_PROTOCOL"].to_s
Rails.application.config.action_mailer.default_url_options[:protocol] = protocol unless protocol.empty?
