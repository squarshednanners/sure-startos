# Sets who can create an account, or prints the current mode when SIGNUP_MODE is
# not given. "closed" also blocks Sure's invitations.
mode = ENV["SIGNUP_MODE"]
unless mode
  puts "STARTOS_MODE=#{Setting.onboarding_state}"
  exit
end

Setting.transaction do
  Setting.onboarding_state = mode
  # Otherwise anyone could join that household without an invitation.
  Setting.invite_only_default_family_id = nil if mode == "invite_only"
end

puts "STARTOS_OK=1"
