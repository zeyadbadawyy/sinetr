-- Sinetr: Auth foundation reconciliation
-- Safe for databases where some or all objects already exist.

ALTER TABLE public.profiles
ENABLE ROW LEVEL SECURITY;

--> statement-breakpoint

-- Ensure the profile-to-auth relationship exists.
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'profiles_id_auth_users_fk'
          AND conrelid = 'public.profiles'::regclass
    ) THEN
        ALTER TABLE public.profiles
        ADD CONSTRAINT profiles_id_auth_users_fk
        FOREIGN KEY (id)
        REFERENCES auth.users(id)
        ON DELETE CASCADE;
    END IF;
END
$$;

--> statement-breakpoint

-- Ensure the profile policies exist.
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename = 'profiles'
          AND policyname = 'Profiles are publicly readable'
    ) THEN
        EXECUTE '
            CREATE POLICY "Profiles are publicly readable"
            ON public.profiles
            FOR SELECT
            TO anon, authenticated
            USING (true)
        ';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename = 'profiles'
          AND policyname = 'Users can create their own profile'
    ) THEN
        EXECUTE '
            CREATE POLICY "Users can create their own profile"
            ON public.profiles
            FOR INSERT
            TO authenticated
            WITH CHECK (auth.uid() = id)
        ';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename = 'profiles'
          AND policyname = 'Users can update their own profile'
    ) THEN
        EXECUTE '
            CREATE POLICY "Users can update their own profile"
            ON public.profiles
            FOR UPDATE
            TO authenticated
            USING (auth.uid() = id)
            WITH CHECK (auth.uid() = id)
        ';
    END IF;
END
$$;

--> statement-breakpoint

-- Ensure the signup function exists.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.profiles (
        id,
        username,
        display_name
    )
    VALUES (
        NEW.id,
        COALESCE(
            NEW.raw_user_meta_data->>'username',
            'user_' || substr(NEW.id::text, 1, 8)
        ),
        COALESCE(
            NEW.raw_user_meta_data->>'display_name',
            'New User'
        )
    );

    RETURN NEW;
END;
$$;

--> statement-breakpoint

-- Ensure the signup trigger exists.
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_trigger
        WHERE tgname = 'on_auth_user_created'
          AND tgrelid = 'auth.users'::regclass
          AND NOT tgisinternal
    ) THEN
        EXECUTE '
            CREATE TRIGGER on_auth_user_created
            AFTER INSERT ON auth.users
            FOR EACH ROW
            EXECUTE FUNCTION public.handle_new_user()
        ';
    END IF;
END
$$;
