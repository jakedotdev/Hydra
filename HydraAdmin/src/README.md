# Hydra Admin App Structure

```
src/
├── api/                    # API and service layer
│   ├── firebase/          # Firebase configuration and helpers
│   │   ├── auth.js        # Authentication related functions
│   │   ├── database.js    # Realtime Database functions
│   │   └── firestore.js   # Firestore functions
│   ├── services/          # Business logic services
│   │   ├── userService.js
│   │   ├── plantService.js
│   │   └── sensorService.js
│   └── index.js           # API exports
│
├── components/            # Reusable components
│   ├── common/           # Common UI components
│   │   ├── Button/
│   │   ├── Card/
│   │   └── Input/
│   ├── layout/           # Layout components
│   │   ├── Header/
│   │   └── Sidebar/
│   └── features/         # Feature-specific components
│       ├── plants/
│       └── users/
│
├── config/               # Configuration files
│   ├── constants.js     # App constants
│   ├── theme.js         # Theme configuration
│   └── routes.js        # Route definitions
│
├── context/             # React Context providers
│   ├── AuthContext.js
│   └── ThemeContext.js
│
├── hooks/               # Custom React hooks
│   ├── useAuth.js
│   └── usePlants.js
│
├── navigation/          # Navigation configuration
│   ├── AppNavigator.js
│   └── AuthNavigator.js
│
├── screens/             # Screen components
│   ├── auth/           # Authentication screens
│   ├── dashboard/      # Dashboard screens
│   ├── plants/         # Plant management screens
│   └── users/          # User management screens
│
├── utils/              # Utility functions
│   ├── formatters.js   # Data formatting utilities
│   ├── validators.js   # Validation utilities
│   └── helpers.js      # General helper functions
│
└── assets/             # Static assets
    ├── images/
    └── icons/
```

## Key Principles

1. **Separation of Concerns**
   - API layer is separate from business logic
   - Components are organized by type and feature
   - Configuration is centralized

2. **Modularity**
   - Each feature has its own directory
   - Components are self-contained
   - Services are feature-specific

3. **Reusability**
   - Common components are shared
   - Utilities are centralized
   - Hooks are reusable

4. **Maintainability**
   - Clear folder structure
   - Consistent naming conventions
   - Feature-based organization

## Usage Guidelines

1. **Components**
   - Place reusable components in `components/common`
   - Feature-specific components go in `components/features`
   - Layout components belong in `components/layout`

2. **Services**
   - All API calls should go through services
   - Services should be feature-specific
   - Use the Firebase helpers from `api/firebase`

3. **Screens**
   - Organize screens by feature
   - Keep screen components focused on layout
   - Use components for reusable UI elements

4. **Utils**
   - Keep utility functions pure
   - Document complex functions
   - Use TypeScript for better type safety 