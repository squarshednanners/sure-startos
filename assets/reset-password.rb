# Sets a new password for one account and signs out its sessions, as Sure's own
# password reset does. Two-factor authentication is left as it is.
require_relative "find-user"
user = startos_user

User.transaction do
  user.update!(password: ENV.fetch("ADMIN_PASSWORD"))
  user.sessions.destroy_all
end

puts "STARTOS_EMAIL=#{user.email}"
