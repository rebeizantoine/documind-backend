const createAuthController = ({ authService }) => ({
  register: async (req, res) => {
    const session = await authService.register(req.body);
    res.status(201).json({ success: true, ...session });
  },

  login: async (req, res) => {
    const session = await authService.login(req.body);
    res.json({ success: true, ...session });
  },
});

module.exports = createAuthController;
