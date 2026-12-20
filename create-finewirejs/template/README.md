# Finewire app

```bash
npm run dev       # start the dev server
npm run build     # type-check and build into dist/
npm run preview   # preview the build
```

```
src/
  main.ts          layout and router
  routes/          one file per URL
    (auth)/        pages here are protected by guard.ts
  components/      reusable components
  services/        shared state
```

Sign-in is a stand-in that accepts any name. Replace it in `src/services/auth.ts`, and check access on your server too.

[Documentation](https://kiranmantha.github.io/finewire/)
