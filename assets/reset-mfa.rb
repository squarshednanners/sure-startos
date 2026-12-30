# Turns two-factor authentication off for one account, passkeys included, and
# signs out its sessions.
require_relative "find-user"
user = startos_user

User.transaction do
  user.disable_mfa!
  user.sessions.destroy_all
  # The mobile app and other OAuth clients. Sure does this itself for passwords.
  user.send(:revoke_oauth_tokens!)
end

puts "STARTOS_EMAIL=#{user.email}"
